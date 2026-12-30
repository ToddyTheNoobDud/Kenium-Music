// Static file imports let Bun include the images in standalone builds.
import kenium from '../../assets/kenium.png' with { type: 'file' }
import playlist from '../../assets/playlist.png' with { type: 'file' }
import add from '../../assets/playlist-add.png' with { type: 'file' }
import reclining from '../../assets/playlist-reclining.png' with {
  type: 'file'
}

export {
  add as 'playlist-add',
  kenium,
  playlist,
  reclining as 'playlist-reclining'
}
