// Static file imports let Bun include the images in standalone builds.
import kenium from '../../assets/kenium.png' with { type: 'file' }
import playlist from '../../assets/playlist.png' with { type: 'file' }
import add from '../../assets/playlist-add.png' with { type: 'file' }
import reclining from '../../assets/playlist-reclining.png' with {
  type: 'file'
}

export {
  kenium,
  playlist,
  add as 'playlist-add',
  reclining as 'playlist-reclining'
}
