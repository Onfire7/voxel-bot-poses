<img src="assets/icon.svg" width="64" height="64" alt="">

# Voxel Bot Poses

[DiceBear](https://www.dicebear.com)'s [Voxel Bot](https://www.dicebear.com/styles/voxel-bot/) avatar style, whose
robots can also sit, wave, cheer and hold things.

![Poses, arms and items](assets/poses.png)

## Usage

The style is a definition file for `@dicebear/core` 11: [`dist/voxel-bot-poses.json`](dist/voxel-bot-poses.json).

```js
import { Avatar, Style } from '@dicebear/core';
import voxelBotPoses from './dist/voxel-bot-poses.json' with { type: 'json' };

const style = new Style(voxelBotPoses);

new Avatar(style, { seed: 'Felix' }).toString();
new Avatar(style, { seed: 'Felix', armsVariant: 'waving', animation: true }).toString();
new Avatar(style, { seed: 'Felix', poseVariant: 'chair', armsVariant: 'holding', itemVariant: 'oilCan' }).toString();
```

All options of Voxel Bot work as before. These are new:

| Option | Values |
| --- | --- |
| `poseVariant` | `standing` `sitting` (on the floor) `chair` |
| `armsVariant` | `down` `leftUp` `rightUp` `bothUp` `waving` `cheering` `onHips` `holding` |
| `itemVariant` | What `holding` arms hold: `oilCan` `book` `phone` `flower` `balloon` `sign` |
| `chairVariant` | `wooden` `stool` |
| `itemColor`, `chairColor` | Colors of the item and the chair. |
| `waveAnimation` `cheerAnimation` `hopAnimation` `sipAnimation` `bobAnimation` | Waving hand, cheering arms, the hop that goes with them, drinking, floating balloon. `animation: true` plays all. |

Without these options, avatars stand with their arms down, and every seed looks exactly as it does in Voxel Bot.
Pass one variant, or several to let the seed choose, as in `poseVariant: ['standing', 'sitting']`.

- Pose and arms can be combined freely.
- Settings can be shared with the related styles: bots do not lie down or drink from cups, so `lying` draws them
  `sitting` and `cup` gives them the `oilCan`.
- Left and right are the avatar's own, so `leftUp` raises the hand on the right of the image.
- `chairProbability: 0` leaves out the chair, to put the avatar on a seat of your own. The feet are where they are
  when standing.
- To put several avatars with the same seed but different poses or items inline into one page, set
  `idRandomization: true`. Otherwise they share ids, and all look like the first one.

## Related styles

- [Voxel Art Poses](https://github.com/Onfire7/voxel-art-poses) and
  [Voxel Fur Poses](https://github.com/Onfire7/voxel-fur-poses) have the same poses.
- [Voxel Bot](https://github.com/dicebear/styles) is the original by DiceBear.

## Development

```sh
npm install
npm run build     # src/ + @dicebear/styles -> dist/voxel-bot-poses.json
npm run preview   # writes preview.html
npm test
```

Poses live in [`src/poses.js`](src/poses.js), arms in [`src/arms.js`](src/arms.js) and items in
[`src/items.js`](src/items.js). The parts they consist of (`leftArm`, `chairLegs`, …) show up as components with options
of their own; the pose picks them, so there is no need to set those.

## License

[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), like Voxel Bot by
[DiceBear](https://www.dicebear.com), which it is based on.
