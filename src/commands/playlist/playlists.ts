import { Command, Declare, LocalesT, Options } from 'seyfert'
import English from '../../languages/en.ts'
import { defineCommand } from '../../shared/defineCommand.ts'
import { AddCommand } from './playlist.add.ts'
import { CreateCommand } from './playlist.create.ts'
import { DeleteCommand } from './playlist.delete.ts'
import { ExportCommand } from './playlist.export.ts'
import { ImportCommand } from './playlist.import.ts'
import { PlayCommand } from './playlist.play.ts'
import { RemoveCommand } from './playlist.remove.ts'
import { ViewCommand } from './playlist.view.ts'

class Playlists extends Command {}

export default defineCommand(
  Playlists,
  Declare({
    name: 'playlists',
    description: English.commands.playlists
  }),
  LocalesT(undefined, 'commands.playlists'),
  Options([
    CreateCommand,
    AddCommand,
    RemoveCommand,
    ViewCommand,
    PlayCommand,
    DeleteCommand,
    ExportCommand,
    ImportCommand
  ])
)
