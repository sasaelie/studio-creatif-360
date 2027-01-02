import { useId, useState } from 'react'
import { descriptionLimit, materialsLimit, type CourseDetails } from '@/lib/course-details'
import admin from '@/app/admin/Admin.module.css'
import styles from './ChampsFicheCours.module.css'

function Rubrique({ name, label, initial, example, limit }: {
  name: keyof CourseDetails
  label: string
  initial?: string
  example: string
  limit: number
}) {
  const id = useId()
  const [text, setText] = useState(initial ?? '')
  const length = Array.from(text).length
  return <div className={admin.field}>
    <div className={styles.heading}>
      <label htmlFor={id}>{label}</label>
      <small id={id + '-count'}>{length} / {limit}</small>
    </div>
    <textarea id={id} name={name} rows={3} maxLength={limit + text.length - length} value={text} placeholder={example}
      aria-describedby={id + '-count'} className={styles.text} onChange={event => setText(event.target.value)} />
  </div>
}

export default function ChampsFicheCours({ description, materials }: CourseDetails) {
  return <>
    <Rubrique name="description" label="Description" initial={description} limit={descriptionLimit}
      example="Que vont apprendre et réaliser les participants ?" />
    <Rubrique name="materials" label="Matériel nécessaire" initial={materials} limit={materialsLimit}
      example="Précisez ce qui est fourni et ce qu’il faut apporter." />
  </>
}
