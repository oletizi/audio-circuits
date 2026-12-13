import sys
S=6.0; OX=70; OY=110
def X(v): return OX+v*S
def Y(v): return OY+v*S
o=[]
W,H=112.66,87.16
o.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" width="2000" height="1520" font-family="Helvetica, Arial, sans-serif">')
o.append('<rect width="1000" height="760" fill="#ffffff"/>')
o.append('<style>.t{font-size:14px;fill:#111}.n{font-size:12px;fill:#333}.h{font-size:20px;font-weight:bold;fill:#111}.z{fill:#fff3b0;stroke:#b08900;stroke-width:2;stroke-dasharray:5 3}.zl{font-size:26px;font-weight:bold;fill:#8a6a00}</style>')
o.append('<text x="20" y="34" class="h">The box from above (layout B, 1590BB size), in mm</text>')
o.append('<text x="20" y="58" class="n">Rear wall at the top, footswitches at the front. Parts drawn are the ones already placed by layout B. Yellow: free wall space.</text>')
o.append(f'<rect x="{X(0)}" y="{Y(0)}" width="{W*S}" height="{H*S}" fill="#fafafa" stroke="#222" stroke-width="2.5"/>')
o.append(f'<text x="{X(W/2)}" y="{Y(0)-10}" text-anchor="middle" class="t">rear wall</text>')
o.append(f'<text x="{X(W/2)}" y="{Y(H)+22}" text-anchor="middle" class="t">front wall</text>')
o.append(f'<text x="{X(0)-14}" y="{Y(H/2)}" text-anchor="middle" class="t" transform="rotate(-90 {X(0)-14} {Y(H/2)})">left wall</text>')
o.append(f'<text x="{X(W)+18}" y="{Y(H/2)}" text-anchor="middle" class="t" transform="rotate(90 {X(W)+18} {Y(H/2)})">right wall</text>')
def zone(x0,y0,x1,y1,l,lx,ly):
    o.append(f'<rect x="{X(x0)}" y="{Y(y0)}" width="{(x1-x0)*S}" height="{(y1-y0)*S}" class="z"/>')
    o.append(f'<text x="{X(lx)}" y="{Y(ly)}" text-anchor="middle" class="zl">{l}</text>')
zone(24,0,89,10,"A",56.33,7.5)
zone(0,69,13,87.16,"B",6.5,81)
zone(99.5,64,112.66,87.16,"C",106,78)
# module outline
o.append(f'<rect x="{X(28.85)}" y="{Y(10.70)}" width="{(83.82-28.85)*S}" height="{(65.82-10.70)*S}" fill="none" stroke="#225" stroke-width="1.5" stroke-dasharray="8 4"/>')
o.append(f'<text x="{X(56.33)}" y="{Y(36)}" text-anchor="middle" class="n" fill="#225">Daisy Seed (under the board)</text>')
# relays
for x0,x1,n in ((12.25,22.75,"relay"),(89.91,100.41,"relay")):
    o.append(f'<rect x="{X(x0)}" y="{Y(1.5)}" width="{(x1-x0)*S}" height="{7*S}" fill="#eee" stroke="#555"/>')
    o.append(f'<text x="{X((x0+x1)/2)}" y="{Y(6)}" text-anchor="middle" class="n">{n}</text>')
# pots
for y in (22,49):
    for x in (28.50,56.33,84.16):
        o.append(f'<circle cx="{X(x)}" cy="{Y(y)}" r="{8.5*S}" fill="#fff" stroke="#444" stroke-width="1.5"/>')
o.append(f'<text x="{X(28.5)}" y="{Y(22)+5}" text-anchor="middle" class="n">POS1</text>')
o.append(f'<text x="{X(56.33)}" y="{Y(22)+5}" text-anchor="middle" class="n">POS2</text>')
o.append(f'<text x="{X(84.16)}" y="{Y(22)+5}" text-anchor="middle" class="n">POS3</text>')
o.append(f'<text x="{X(28.5)}" y="{Y(49)+5}" text-anchor="middle" class="n">POS4</text>')
o.append(f'<text x="{X(56.33)}" y="{Y(49)+5}" text-anchor="middle" class="n">POS5</text>')
o.append(f'<text x="{X(84.16)}" y="{Y(49)+5}" text-anchor="middle" class="n">POS6</text>')
# footswitch boards and collars
for x0,x1,cx,n in ((13.5,37.5,25.5,"FSW1"),(75.16,99.16,87.16,"FSW2")):
    o.append(f'<rect x="{X(x0)}" y="{Y(70.5)}" width="{24*S}" height="{15*S}" fill="none" stroke="#777" stroke-dasharray="3 3"/>')
    o.append(f'<rect x="{X(cx-7.025)}" y="{Y(77-7.025)}" width="{14.05*S}" height="{14.05*S}" fill="#ddd" stroke="#333"/>')
    o.append(f'<text x="{X(cx)}" y="{Y(77)+5}" text-anchor="middle" class="n">{n}</text>')
for x,n in ((42.0,"LED1"),(70.66,"LED2")):
    o.append(f'<circle cx="{X(x)}" cy="{Y(77)}" r="{2.5*S}" fill="#f6c" stroke="#a36"/>')
    o.append(f'<text x="{X(x)}" y="{Y(77)+30}" text-anchor="middle" class="n">{n}</text>')
# jacks
def jack(x0,x1,cy,h,n,anchor,tx):
    o.append(f'<rect x="{X(x0)}" y="{Y(cy-h/2)}" width="{(x1-x0)*S}" height="{h*S}" fill="#dfe8df" stroke="#333"/>')
    o.append(f'<text x="{X(tx)}" y="{Y(cy)+5}" text-anchor="middle" class="n">{n}</text>')
jack(0,20.86,20.4,14,"OUT L",0,10.4)
jack(0,20.86,40.2,14,"OUT R",0,10.4)
jack(0,20.86,60.0,14,"EXP",0,10.4)
jack(91.80,112.66,20.4,14,"IN L",0,102.2)
jack(91.80,112.66,40.2,14,"IN R",0,102.2)
jack(98.11,112.66,57.0,11,"9V DC",0,105.4)
y0=Y(H)+60
o.append(f'<text x="20" y="{y0}" class="t">To place: the USB-C socket, MIDI IN (3.5 mm TRS) and MIDI OUT (3.5 mm TRS).</text>')
o.append(f'<text x="20" y="{y0+22}" class="n">A: rear wall between the relays, about 65 wide. B: left wall below EXP, about 18 deep. C: right wall below 9V DC, about 23 deep.</text>')
o.append(f'<text x="20" y="{y0+42}" class="n">Wall space sizes are read off layout B and are approximate; the layout would confirm each fit.</text>')
o.append('</svg>')
open(sys.argv[1],'w').write("\n".join(o))
