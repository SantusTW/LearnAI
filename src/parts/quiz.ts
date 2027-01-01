/** A question with three answers that float in front of the player. Answering is a click in the world. */
import { Box3, Sprite, SpriteMaterial, Vector3 } from 'three';
import type { VoiceId } from '../text/voice-en.ts';
import type { Game, Thing } from '../world/game.ts';
import { floatingSign } from '../world/signs.ts';

export interface Answer {
  text: string;
  /** What the guide says about it. Without this, any answer is accepted. */
  reply?: VoiceId;
  right?: boolean;
}
export interface Question {
  ask: VoiceId;
  text: string;
  answers: Answer[];
}

const FAR = 7;
const WIDE = 3.5;
const HIGH = 1.25;
const SIZE = new Vector3(1, 1, 1);

/**
 * Asks until the right answer is found. Resolves with the first answer the player gave. The question
 * stays in its room: who walks away finds it again later. `lift` keeps the view below free.
 */
export async function askQuestion(game: Game, room: string, q: Question, lift = 0): Promise<number> {
  const { camera, scene } = game.stage;
  const right = new Vector3();
  const up = new Vector3();
  const ahead = new Vector3();
  const to = new Vector3();
  let yaw = game.player.yaw;
  let away = 0;
  let first = -1;
  let here = false;

  const front = (s: Sprite) => {
    s.material.depthTest = false;
    s.material.fog = false;
    s.renderOrder = 10;
    s.visible = false;
    scene.add(s);
    return s;
  };
  const title = front(floatingSign(q.text, 1.5, { back: '#26303a', color: '#fbf4e6', max: 0.36, weight: 600 }, 110, 8.6));
  const signs = q.answers.map((a) => front(floatingSign(a.text, HIGH, { back: '#fbf4e6', max: 0.32, weight: 600 }, 120, WIDE)));
  const boxes = signs.map(() => new Box3());
  const gone = new Set<number>();

  /** Answers walk along with the player. Turning far away brings them back into view. */
  const place = (dt: number) => {
    if (here !== (game.room.id === room)) {
      here = !here;
      game.asking += here ? 1 : -1;
      for (const s of [title, ...signs]) s.visible = here;
      yaw = game.player.yaw;
      away = 0;
    }
    if (!here) return;
    const turn = Math.atan2(Math.sin(game.player.yaw - yaw), Math.cos(game.player.yaw - yaw));
    away = Math.abs(turn) > 1.25 ? away + dt : 0;
    if (away > 0.7) {
      yaw = game.player.yaw;
      away = 0;
    }
    const eye = camera.position;
    const spot = (s: Sprite, side: number, high: number) => s.position.set(
      eye.x - Math.sin(yaw) * FAR + Math.cos(yaw) * side, eye.y + high, eye.z - Math.cos(yaw) * FAR - Math.sin(yaw) * side);
    spot(title, 0, 2.05 + lift);
    signs.forEach((s, i) => {
      spot(s, (i - (signs.length - 1) / 2) * (WIDE + 0.45), 0.35 + lift);
      boxes[i]!.setFromCenterAndSize(s.position, SIZE);
    });
  };

  return new Promise((done) => {
    const finish = () => {
      if (here) game.asking--;
      game.everyFrame.delete(place);
      for (const s of [title, ...signs]) {
        scene.remove(s);
        s.material.map?.dispose();
        s.material.dispose();
      }
      for (const t of things) game.things.delete(t);
      done(first);
    };
    const things = signs.map((sign, i): Thing => ({
      name: `answer ${i + 1}`,
      box: boxes[i]!,
      reach: FAR * 1.5,
      floating: true,
      hint: () => (gone.has(i) || !here ? null : q.answers[i]!.text),
      // Signs always face the camera, so the crosshair can be compared directly.
      hit: () => {
        if (!here) return Infinity;
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        up.setFromMatrixColumn(camera.matrixWorld, 1);
        ahead.setFromMatrixColumn(camera.matrixWorld, 2).negate();
        to.copy(sign.position).sub(camera.position);
        const on = to.dot(ahead) > 0 && Math.abs(to.dot(right)) < WIDE / 2 && Math.abs(to.dot(up)) < HIGH / 2;
        return on ? to.length() : Infinity;
      },
      over: (on) => sign.scale.set(WIDE * (on ? 1.06 : 1), HIGH * (on ? 1.06 : 1), 1),
      use: () => {
        if (gone.has(i)) return;
        if (first < 0) first = i;
        const { reply, right: correct } = q.answers[i]!;
        if (!reply) {
          game.sound.good();
          finish();
        } else if (correct) {
          game.sound.good();
          (sign.material as SpriteMaterial).color.set('#b9e08f');
          signs.forEach((s, n) => n !== i && (s.material.opacity = 0.15));
          signs.forEach((_, n) => gone.add(n));
          void game.tell(room, 'now', reply).then(finish);
        } else {
          game.sound.no();
          gone.add(i);
          sign.material.opacity = 0.3;
          void game.tell(room, 'now', reply);
        }
      },
    }));
    for (const t of things) game.things.add(t);
    place(0);
    game.everyFrame.add(place);
    void game.tell(room, 'now', q.ask);
  });
}
