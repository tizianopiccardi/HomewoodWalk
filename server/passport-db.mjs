import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {randomBytes,createHash} from 'node:crypto'

export const day=86400000
export const id=()=>randomBytes(16).toString('hex')
export const hash=v=>createHash('sha256').update(v).digest('hex')
export function check(ok,message='Please try again.',status=400){
 if(!ok)throw Object.assign(Error(message),{status})
}
export function database(dir){
 const db=new DatabaseSync(dir?join(dir,'passport.sqlite'):':memory:')
 db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA synchronous=NORMAL;
 PRAGMA foreign_keys=ON;
 PRAGMA busy_timeout=2000;
 CREATE TABLE IF NOT EXISTS people(
  id TEXT PRIMARY KEY, name TEXT, joined INTEGER, seen INTEGER, consent INTEGER DEFAULT 0,
  subject TEXT UNIQUE, registered INTEGER DEFAULT 0, variant TEXT, banned INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS secrets(name TEXT PRIMARY KEY, value TEXT);
 CREATE TABLE IF NOT EXISTS addresses(digest TEXT PRIMARY KEY, owner TEXT UNIQUE REFERENCES people ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS keys(
  cid TEXT PRIMARY KEY, owner TEXT REFERENCES people ON DELETE CASCADE, pub BLOB, counter INTEGER);
 CREATE TABLE IF NOT EXISTS tokens(
  digest TEXT PRIMARY KEY, owner TEXT REFERENCES people ON DELETE CASCADE, expires INTEGER);
 CREATE INDEX IF NOT EXISTS tokens_by_owner ON tokens(owner);
 CREATE TABLE IF NOT EXISTS stamps(
  owner TEXT REFERENCES people ON DELETE CASCADE, badge TEXT, title TEXT, at INTEGER, PRIMARY KEY(owner,badge));
 CREATE TABLE IF NOT EXISTS objects(
  id TEXT PRIMARY KEY, kind TEXT, author TEXT REFERENCES people ON DELETE SET NULL,
  body TEXT,x REAL,z REAL,at INTEGER,expires INTEGER,hidden INTEGER DEFAULT 0,
  carrier TEXT REFERENCES people ON DELETE SET NULL, held INTEGER);
 CREATE INDEX IF NOT EXISTS objects_by_time ON objects(expires);
 CREATE INDEX IF NOT EXISTS objects_by_author ON objects(author);
 CREATE UNIQUE INDEX IF NOT EXISTS one_card ON objects(carrier) WHERE carrier IS NOT NULL;
 CREATE TABLE IF NOT EXISTS pins(
  item TEXT PRIMARY KEY REFERENCES objects ON DELETE CASCADE, board TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS pins_by_board ON pins(board);
 CREATE TABLE IF NOT EXISTS entries(
  id TEXT PRIMARY KEY, item TEXT REFERENCES objects ON DELETE CASCADE, author TEXT REFERENCES people ON DELETE SET NULL,
  kind TEXT, body TEXT, at INTEGER,x REAL,z REAL,hidden INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS entries_by_item ON entries(item,at);
 CREATE INDEX IF NOT EXISTS entries_by_author ON entries(author,at);
 CREATE UNIQUE INDEX IF NOT EXISTS one_mark ON entries(item,author,kind) WHERE kind IN ('heart','save');
 CREATE TABLE IF NOT EXISTS mail(
  id INTEGER PRIMARY KEY, owner TEXT REFERENCES people ON DELETE CASCADE, item TEXT REFERENCES objects ON DELETE CASCADE,
  at INTEGER, body TEXT, opened INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS mail_by_owner ON mail(owner,at);
 CREATE TABLE IF NOT EXISTS flags(
  reporter TEXT REFERENCES people ON DELETE CASCADE, item TEXT REFERENCES objects ON DELETE CASCADE,
  entry TEXT, at INTEGER, resolved INTEGER DEFAULT 0, PRIMARY KEY(reporter,item,entry));
 CREATE TABLE IF NOT EXISTS blocks(owner TEXT REFERENCES people ON DELETE CASCADE,
  other TEXT REFERENCES people ON DELETE CASCADE, PRIMARY KEY(owner,other));
 CREATE TABLE IF NOT EXISTS events(
  seq INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, actor TEXT, session TEXT, type TEXT, object TEXT,
  peer TEXT, x INTEGER,z INTEGER, online INTEGER, nearby INTEGER, variant TEXT, registered INTEGER,
  version TEXT, detail TEXT);
 CREATE INDEX IF NOT EXISTS events_by_time ON events(at);
 CREATE INDEX IF NOT EXISTS events_by_actor ON events(actor,at);
 CREATE INDEX IF NOT EXISTS events_by_type ON events(type,at);
 CREATE INDEX IF NOT EXISTS events_by_peer ON events(peer);
 `)
 const statements=new Map()
 function query(sql){
  if(!statements.has(sql))statements.set(sql,db.prepare(sql))
  return statements.get(sql)
 }
 function transaction(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}
  catch(e){db.exec('ROLLBACK');throw e}
 }
 return {db,transaction,run:(s,...a)=>query(s).run(...a),one:(s,...a)=>query(s).get(...a),all:(s,...a)=>query(s).all(...a)}
}
