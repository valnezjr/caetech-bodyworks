interface Props {layer:'macro'|'meso';parameter:'roof'|'width'|'shoulder';onParameter:(value:'roof'|'width'|'shoulder')=>void}
export function LayerCurveEditor({layer,parameter,onParameter}:Props){
  return <div className="inspector-group"><div className="inspector-group-content">
    <label className="bezier-density">{layer==='macro'?'Contorno do volume no canvas':'Transição entre loops no canvas'}<select aria-label={`${layer}: parâmetro no canvas`} value={parameter} onChange={e=>onParameter(e.target.value as typeof parameter)}><option value="roof">Altura</option><option value="width">Largura</option>{layer==='meso'&&<option value="shoulder">Ombro</option>}</select></label>
    <p className="layer-description">Selecione e arraste os pontos diretamente sobre a carroceria. Use as setas do gizmo para restringir o movimento.</p>
  </div></div>;
}
