import chess,chess.syzygy,tempfile,urllib.request,random
for line in [('e4','e5','f3','Nc6','g4','Qh4+'),('f3','e5','g4','Qh4#')]:
 b=chess.Board()
 for san in line: b.push_san(san)
 print('RULES',b.fen(),b.is_checkmate(),sorted(b.san(m) for m in b.legal_moves))
with tempfile.TemporaryDirectory() as d:
 urllib.request.urlretrieve('https://raw.githubusercontent.com/niklasf/python-chess/0ae24c0791c05276a67fa1f54b8170f051168ce3/data/syzygy/regular/KPvK.rtbw',d+'/KPvK.rtbw')
 rng=random.Random(16)
 with chess.syzygy.open_tablebase(d) as tb:
  for _ in range(40000):
   b=chess.Board(None)
   wk,bk,p=rng.sample(range(64),3)
   if chess.square_rank(p) not in range(2,6): continue
   for sq,pc in [(wk,chess.Piece(chess.KING,True)),(bk,chess.Piece(chess.KING,False)),(p,chess.Piece(chess.PAWN,True))]:b.set_piece_at(sq,pc)
   b.turn=chess.BLACK
   if not b.is_valid() or b.is_check() or tb.probe_wdl(b)!=0: continue
   rows={}
   for m in list(b.legal_moves):
    san=b.san(m); b.push(m); rows[san]=-tb.probe_wdl(b); b.pop()
   if list(rows.values()).count(0)==2 and -2 in rows.values():
    print('TABLEBASE',b.fen(),rows,flush=True);break
