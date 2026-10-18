cd "${0:A:h}"
state() { bun -e "const s=JSON.parse(require('fs').readFileSync(require('os').tmpdir()+'/spike-registry-state.json','utf8')); console.log(s.$1)"; }
fresh() { bun run.ts stop >/dev/null 2>&1; bun run.ts prepare >/dev/null 2>&1; APP=$(state app); PORT=$(state port); OUT=$(state out); HM=$(state home); }
sh() { bun run.ts shadcn "$@" 2>&1 | grep -v "^$" | grep -vE "^\s+at |Checking registry|Installing dependencies\.$" ; }
gs() { (cd $APP && rtk bypass git status --porcelain -uall); }
echo "##### S0 versions"; bunx --bun shadcn@4.22.0 --version; bun --version
echo "##### S1 validate + build"; (cd src && env -u REGISTRY_URL bunx --bun shadcn@4.22.0 registry validate 2>&1)
fresh; ls $OUT; echo "--- out/base.json (deps, css, cssVars, files[].target)"; bun -e "const j=JSON.parse(require('fs').readFileSync('$OUT/base.json','utf8')); console.log(JSON.stringify({type:j.type,extends:j.extends,dependencies:j.dependencies,css:j.css,cssVars:j.cssVars,files:j.files.map(f=>({path:f.path,type:f.type,target:f.target}))},null,2))"
echo "--- out/button.json files"; bun -e "const j=JSON.parse(require('fs').readFileSync('$OUT/button.json','utf8')); console.log(JSON.stringify(j.files.map(f=>({path:f.path,type:f.type}))))"
echo "##### S2 main flow: add base, add button"
sh add @sapphire/base --yes; sh add @sapphire/button --yes
echo "--- git status"; gs
echo "--- diff package.json"; (cd $APP && rtk bypass git diff --no-color -U0 -- package.json | grep '^[+-]')
echo "--- diff components.json"; (cd $APP && rtk bypass git diff --no-color -- components.json | wc -l)
echo "--- index.css"; cat $APP/src/index.css
echo "--- lock"; (cd $APP && grep -nE '^    "(@kongmy-dev/sapphire-ui|@fontsource-variable/inter|clsx)"' bun.lock | cut -c1-120)
echo "--- installed"; (cd $APP && for p in @kongmy-dev/sapphire-ui @fontsource-variable/inter clsx; do echo "$p $(bun -e "console.log(require('./node_modules/$p/package.json').version)")"; done)
echo "--- skill"; ls -la $APP/.claude/skills/sapphire; echo "--- files under src"; (cd $APP && rtk bypass find src -type f | sort)
echo "--- HOME (set for CLI) files excluding bun's own cache"; rtk bypass find $HM -type f -not -path "*/Library/Caches/bun/*" | wc -l; echo "--- real ~/.claude/skills"; ls ~/.claude/skills
echo "--- tsc"; (cd $APP && bunx tsc --noEmit 2>&1 | head -5; echo "tsc exit=$?")
echo "--- vite build"; (cd $APP && bunx vite build 2>&1 | grep -vE "^\s+at " | tail -12; echo "--- dist css has .sp-button / sapphire / font-face:"; for p in 'sp-button' 'font-face'; do echo "$p: $(cat dist/assets/*.css | grep -o "$p" | wc -l)"; done)
echo "##### S3 versioned font dependency on a font item"
fresh; sh add @sapphire/probe-font-versioned --yes | tail -3; echo "--- index.css"; cat $APP/src/index.css; echo "--- pkg"; (cd $APP && rtk bypass git diff --no-color -U0 -- package.json | grep '^[+-] ')
sh add @sapphire/button --yes >/dev/null; echo "--- vite build"; (cd $APP && bunx vite build 2>&1 | grep -E "built|failed|Can.t resolve" | head -3)
echo "##### S4 font mechanism flavour (base pins, font item unversioned)"
fresh; sh add @sapphire/probe-base-font-mechanism --yes | tail -2; echo "--- index.css"; cat $APP/src/index.css; echo "--- pkg"; (cd $APP && rtk bypass git diff --no-color -U0 -- package.json | grep '^[+-] ')
echo "##### S4b cssVars flavour of the font variable"
fresh; sh add @sapphire/probe-base-css-vars --yes | tail -2; echo "--- index.css"; cat $APP/src/index.css
echo "##### S5 three font items at once"
fresh; sh add @sapphire/probe-fonts-all --yes | tail -2; echo "--- index.css"; cat $APP/src/index.css; echo "--- pkg"; (cd $APP && rtk bypass git diff --no-color -U0 -- package.json | grep '^[+-] ')
echo "##### S6 file probes"
fresh
for item in probe-parent probe-abs probe-css-file probe-css-style probe-example probe-inline-css; do echo "=== add @sapphire/$item"; sh add @sapphire/$item --yes | grep -E "unsafe|^exit|Created|Skipped|^\s+- "; done
echo "--- git status"; gs; echo "--- outside the app"; rtk bypass find $(dirname $APP) -maxdepth 1 | sort; ls -d /spike-abs-target 2>&1; echo "--- index.css"; cat $APP/src/index.css
echo "##### S7 existing CSS imports + repeated add"
fresh
printf "@import 'tailwindcss';\n@import 'tw-animate-css';\n\n:root {\n  --radius: 0.5rem;\n}\n" > $APP/src/index.css
(cd $APP && git add -A && git -c user.name=spike -c user.email=spike@example.invalid commit -qm css)
sh add @sapphire/base --yes | grep -E "^exit"; echo "--- index.css after 1st add"; cat $APP/src/index.css
sh add @sapphire/base --yes | grep -E "^exit|Skipped"; sh add @sapphire/base --yes --overwrite | grep -E "^exit|Skipped"; echo "--- index.css after 3 adds (md5 vs after 1st)"; md5 -q $APP/src/index.css; (cd $APP && grep -c '@import "@kongmy-dev' src/index.css)
echo "##### S8 init"
fresh; echo "=== init @sapphire/base, components.json present, no --force"; sh init @sapphire/base --yes | head -3; gs
echo "=== init @sapphire/base --force --no-reinstall"; sh init @sapphire/base --yes --force --no-reinstall | grep -E "^exit|Created|Updating|^\s+- "; gs; echo "--- pkg"; (cd $APP && rtk bypass git diff --no-color -U0 -- package.json | grep '^[+-] '); echo "--- components.json diff"; (cd $APP && rtk bypass git diff --no-color -U0 -- components.json | grep '^[+-]'); echo "--- index.css"; cat $APP/src/index.css
echo "=== init <URL>/base.json, no components.json"
fresh; (cd $APP && git rm -q components.json && git -c user.name=spike -c user.email=spike@example.invalid commit -qm nocj); sh init http://127.0.0.1:$PORT/r/base.json --yes --no-reinstall | grep -E "^exit|Created|Updating|rror|Unknown|^\s+- "; gs; echo "--- components.json registries"; grep -A3 registries $APP/components.json
bun run.ts stop >/dev/null 2>&1
echo "##### END"
