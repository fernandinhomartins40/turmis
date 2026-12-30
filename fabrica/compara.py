# uso: compara.py <arte.png> <3d.png> -> saida/lado.png
import sys;from PIL import Image
a,b=[Image.open(f).convert('RGB').resize((1000,1000),Image.LANCZOS) for f in sys.argv[1:3]]
im=Image.new('RGB',(2000,1000));im.paste(a,(0,0));im.paste(b,(1000,0));im.save('saida/lado.png')
