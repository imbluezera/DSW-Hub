from pathlib import Path
import json, shutil
# License inventory, including transitive tooling and the actual installed font licenses.
root=Path('node_modules');rows=[];seen=set();missing=[]
for pkg in root.rglob('package.json'):
 if any(x in pkg.parts for x in ['.cache','dist','build','test','tests','fixtures','examples']):continue
 try:d=json.loads(pkg.read_text(encoding='utf-8'))
 except (ValueError,UnicodeError):continue
 if not d.get('name') or not d.get('version'):continue
 key=(d['name'],d['version'])
 if key in seen:continue
 seen.add(key)
 license=d.get('license','NOT DECLARED')
 if isinstance(license,dict):license=license.get('type',str(license))
 license=str(license)
 source=pkg.parent
 notice_files=[f for f in source.iterdir() if f.is_file() and (f.name.upper().startswith(('LICENSE','LICENCE','COPYING','NOTICE','OFL','THIRDPARTY','THIRD_PARTY','THIRD-PARTY')))]
 safe=d['name'].replace('@','').replace('/','__')+'-'+d['version']
 dest=Path('licenses/packages')/safe
 if notice_files:
  dest.mkdir(parents=True,exist_ok=True)
  for f in notice_files:shutil.copyfile(f,dest/f.name)
 else:missing.append(key)
 rows.append((d['name'],d['version'],license, len(notice_files)>0))
Path('licenses/DEPENDENCIES.md').write_text('# Installed dependency inventory\n\nGenerated from package-lock.json installation; full notices are in packages/. MIT, ISC, BSD, Apache-2.0 and OFL are compatible with this MIT project. Dual-licensed tools retain their original terms. Electron bundles Chromium and additional third-party notices in its distribution.\n\n| Package | Version | Declared license | Notice copied |\n|---|---|---|---|\n'+''.join(f'| {name} | {version} | {license} | {"yes" if copied else "metadata only"} |\n' for name,version,license,copied in sorted(rows)),encoding='utf-8')
print('License inventory:',len(rows),'packages; metadata only:',missing)
