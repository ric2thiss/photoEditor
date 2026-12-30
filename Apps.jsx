import React,{useId} from 'react'
export default function Apps(){
 const id=useId()
 return <><button className="suiteButton" popoverTarget={id} aria-label="Apps" title="Apps"><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="6" height="6" rx="1.5"/><rect x="2" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="2" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg><span>Apps</span></button>
<nav className="suiteLinks" id={id} popover="auto" aria-label="Apps">
<a href="https://camscanner-project.vercel.app/" target="_blank" rel="noopener noreferrer">WaveScan<small>Scan documents ↗</small></a>
<a href="https://editmypdf-ric.vercel.app/" target="_blank" rel="noopener noreferrer">Paperik<small>Edit PDFs ↗</small></a>
<div aria-current="page">Ricreates<small>Current app</small></div>
<a href="https://editmysignature-ric.vercel.app/" target="_blank" rel="noopener noreferrer">RicInk<small>Edit signatures ↗</small></a>
</nav></>
}
