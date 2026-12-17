export const Mast=({title,tag,children})=><header className="mast"><div><h1>{title}</h1>{tag&&<p className="tagline">{tag}</p>}</div><div className="mast-r">{children}</div></header>
export const fmt=d=>d?new Date(d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):''
