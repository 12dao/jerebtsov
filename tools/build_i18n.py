import json,re,sys,glob,os
here=os.path.dirname(os.path.abspath(__file__))
def norm(s): return re.sub(r'\s+',' ',s.replace('\xa0',' ')).strip()
D={}
for f in sorted(glob.glob(os.path.join(here,'en_[0-9].tsv'))):
    for n,line in enumerate(open(f,encoding='utf-8'),1):
        line=line.rstrip('\n')
        if not line.strip(): continue
        if line.count('\t')!=1: sys.exit('bad line %s:%d %r'%(f,n,line[:80]))
        ru,en=line.split('\t'); ru=norm(ru); en=en.strip()
        if ru in D and D[ru]!=en: print('dup differs:',ru[:60],'|',D[ru][:40],'|',en[:40])
        D[ru]=en
FR=[]
for line in open(os.path.join(here,'en_frag.tsv'),encoding='utf-8'):
    line=line.rstrip('\n')
    if line: FR.append(line.split('\t'))
RX=[[r'^(\d+) / (\d+)$','$1 / $2'],[r', в (\d)',', at $1'],[r'^от (\d[\d ]*) р / м²$','from $1 RUB / m²'],[r'^от (\d[\d ]*) р / шт$','from $1 RUB / pc'],[r'^(\d[\d ]*) р / шт$','$1 RUB / pc'],[r'^от (\d[\d ]*) р\.?$','from $1 RUB'],[r'^(\d[\d ]*) р\.?$','$1 RUB']]
out='/* Английские тексты сайта: русская строка → английская. Собирается из tools/en_*.tsv */\n'
out+='window.JX_EN='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n'
out+='window.JX_EN_FRAG='+json.dumps(FR,ensure_ascii=False,separators=(',',':'))+';\n'
out+='window.JX_EN_RX='+json.dumps(RX,ensure_ascii=False,separators=(',',':'))+';\n'
open(sys.argv[1],'w',encoding='utf-8').write(out)
print(len(D),'entries',len(out),'bytes')
