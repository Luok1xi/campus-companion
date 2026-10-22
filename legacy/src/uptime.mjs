// Records when this local service is actually running, so the character can tell
// "the user was quiet" apart from "I was switched off and could neither hear nor speak".
export class Uptime{
  constructor(db,clock){
    Object.assign(this,{db,clock});
    db.exec('CREATE TABLE IF NOT EXISTS uptime(id INTEGER PRIMARY KEY AUTOINCREMENT,started INTEGER NOT NULL,last_seen INTEGER NOT NULL)');
    const now=clock();
    this.id=Number(db.prepare('INSERT INTO uptime(started,last_seen) VALUES(?,?)').run(now,now).lastInsertRowid);
    db.exec('DELETE FROM uptime WHERE id NOT IN (SELECT id FROM uptime ORDER BY id DESC LIMIT 400)');
  }
  beat(){this.db.prepare('UPDATE uptime SET last_seen=? WHERE id=?').run(this.clock(),this.id);}
  // Offline stretches of at least `min` minutes that ended after `since`.
  gaps(since,{min=60}={}){
    const rows=this.db.prepare('SELECT started,last_seen FROM uptime ORDER BY id').all(),out=[];
    for(let i=1;i<rows.length;i++){const from=rows[i-1].last_seen,to=rows[i].started;if(to-from>=min&&to>since)out.push({from,to,minutes:to-from});}
    return out;
  }
}
