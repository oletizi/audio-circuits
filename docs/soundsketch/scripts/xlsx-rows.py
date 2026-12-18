import zipfile,re,sys,xml.etree.ElementTree as ET
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
z=zipfile.ZipFile(sys.argv[1])
ss=[]
if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',ns):
        ss.append(''.join(t.text or '' for t in si.iter('{%s}t'%ns['m'])))
sh=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
for row in sh.iter('{%s}row'%ns['m']):
    vals=[]
    for c in row.findall('m:c',ns):
        v=c.find('m:v',ns); t=c.get('t')
        if t=='inlineStr': vals.append(''.join(x.text or '' for x in c.iter('{%s}t'%ns['m'])))
        elif v is None: vals.append('')
        elif t=='s': vals.append(ss[int(v.text)])
        else: vals.append(v.text)
    if any(vals): print(' | '.join(vals)[:260])
