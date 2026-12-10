import {Field} from 'mothership-ds';
import type {Project,ProfilePointId,SurfaceTreatment} from '../core/project.ts';
interface Props {project:Project;line:ProfilePointId;change:(values:Project['surfaceTreatments'])=>void;begin:()=>void;end:()=>void}
export function SurfaceTreatmentEditor({project,line,change,begin,end}:Props){
  const treatment=project.surfaceTreatments?.[line];
  function set(values:SurfaceTreatment|undefined){const next={...project.surfaceTreatments};if(values)next[line]=values;else delete next[line];change(next);}
  return <div className="inspector-group"><div className="inspector-group-content">
    <Field label="Tratamento da transição"><select aria-label="Tratamento da transição" value={treatment?.kind??'profile'} onChange={e=>set(e.target.value==='profile'?undefined:{kind:e.target.value as SurfaceTreatment['kind'],width:treatment?.width??80})}>
      <option value="profile">Usar refino local do perfil</option><option value="marked">Marcada</option><option value="rounded">Arredondada</option><option value="integrated">Integrada</option>
    </select></Field>
    {treatment&&treatment.kind!=='marked'&&<label className="bezier-density">Largura da transição · {treatment.width} mm<input aria-label="Largura da transição" type="range" min="20" max="400" step="5" value={treatment.width} onPointerDown={begin} onPointerUp={end} onKeyDown={begin} onKeyUp={end} onBlur={end} onChange={e=>set({...treatment,width:Number(e.target.value)})}/></label>}
    <p className="layer-description">{!treatment?'Preserva a tensão e os vincos de cada seção.':treatment.kind==='marked'?'Mantém uma mudança de direção definida na linha.':treatment.kind==='rounded'?'Arredonda a passagem entre as superfícies, mantendo a direção tangente.':'Distribui a transição para integrar a linha ao fluxo da superfície.'}</p>
    <p className="layer-description">O tratamento vale para a linha inteira. Os ajustes locais do perfil ficam preservados.</p>
  </div></div>;
}
