# Asset pipeline for the temple game

Everything in `public/caishen/assets` and `public/caishen/fonts` is made by these scripts; nothing here runs in production.
Needs Python with `numpy numba scipy scikit-image pillow fonttools brotli bpy` (Blender as a module). The light bake takes about five minutes on four cores.

| Script | Makes |
| --- | --- |
| `textures.py` (`texlib.py`, `signs.json`) | tileable colour + normal maps, signs, city facades |
| `sky.py` | sunset and night sky panoramas |
| `sculpt.py`, `sculpt_run.py` (`sdf.py`) | statue, lions, dragons, cat, props, as signed distance fields turned into meshes |
| `temple.py` (`geo.py`), `blend.py` | the temple and street, assembled in code |
| `bake.py` | two light bakes per vertex: sky + sun bounce, lamps + neon |
| `pack.py` | `site.txt` / `site.json`, the compressed mesh pack |
| `hand.py` | the rigged hand, `hand.json` |
| `fonts.py` | font subsets; **run it again after changing any Chinese text** |

Set `CAISHEN_WORK` to a scratch folder for intermediate files and `CAISHEN_FONTS` to a folder with the unpacked fontsource packages.
`assets/sizes.json` lists file sizes for the loading bar; refresh it when assets change.
