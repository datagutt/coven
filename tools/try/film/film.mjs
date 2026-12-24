// Films the real app, one frame at a time, against a pretend evening of streams.
//
//   FILM=1 ../try.sh DIR build         builds the server and the app once
//   node film.mjs DIR OUT CLIP...      films clips.mjs's CLIPs into OUT/CLIP.mp4, with notes in OUT/CLIP.json
//
// The app's clock stands still. For each frame it is moved on by 1/60 s, what happens then is made
// to happen, and once the app has heard of it, it draws. So a clip is as smooth as on a fast screen,
// however long a frame takes here. The pretend platforms send at the times the clip says; the real
// server passes chat on at most ten times a second for each platform, so that is how it reaches the
// app here too, see `post`. MAX=60 films only the first 60 frames; KEEP=1 leaves every frame there.
import fs from 'fs'; import { Stage, sleep, log } from './stage.mjs'; import { clips } from './clips.mjs';
fs.mkdirSync(process.argv[3], { recursive: true });
let stage; const stop = () => { stage?.down(); process.exit(1); }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
for (const name of process.argv.slice(4)) {
  const [opts, act] = clips[name]; stage = new Stage(name, opts);
  try { await stage.up(); await act(stage); } catch (e) { log(name, e); process.exitCode = 1; }
  stage.down(); await sleep(700);
}
process.exit();
