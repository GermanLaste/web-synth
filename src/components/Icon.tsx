const paths = {
  close: 'M6 6l12 12M18 6 6 18',
  play: 'M6.5 4.7Q6.5 3 8 4L20 11Q21.4 12 20 13L8 20Q6.5 21 6.5 19.3Z',
  stop: 'M5 5h14v14H5Z',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  save: 'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v6h8V3M7 21v-8h10v8',
  export: 'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12q2 0 2-2v-4',
  import: 'M12 16V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12q2 0 2-2v-4',
  share: 'M8 11 16 6M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  piano: 'M4 3.5H20Q22 3.5 22 5.5v13q0 2-2 2H4q-2 0-2-2v-13q0-2 2-2ZM7 4v9h3V4m4 0v9h3V4M8.5 13v7m7-7v7',
  wave: 'M2 12h4l3-9 5 18 3-9h5',
  check: 'M4 12l5 5L20 6',
  chevron: 'M6 9l6 6 6-6',
  book: 'M3 4v16M7.5 4v16M12 7v13M15 4l5.5 15.5',
  reset: 'M3.5 5v5.5H9M4 10a8.5 8.5 0 1 1 .8 6',
  github: 'M9 21v-3c0-1 .2-1.65.7-2.1-3-.33-6.2-1.45-6.2-6.3a5.1 5.1 0 0 1 1.45-3.65C4.6 5 4.6 3.4 5.1 2.3c0 0 1.2-.4 3.9 1.45q3-.8 6 0c2.7-1.85 3.9-1.45 3.9-1.45.5 1.1.5 2.7.15 3.65A5.1 5.1 0 0 1 20.5 9.6c0 4.85-3.2 6-6.2 6.3.5.45.7 1 .7 2.1v3M9 19.2c-3 .95-4.3-.75-4.9-1.6Q3.4 16.4 2 16.5',
  left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  midi: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM10 21.5V18h4v3.5M6 12h.1m1.6-4.2h.1M12 6h.1m4.1 1.8h.1M18 12h.1',
  volume: 'M3 9h4l5-4v14l-5-4H3ZM16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  keys: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15.5h6',
  sliders: 'M5 3v8m0 5v5M12 3v2m0 5v11M19 3v11m0 5v2M2.5 11h5v5h-5ZM9.5 5h5v5h-5ZM16.5 14h5v5h-5Z',
  falls: 'M4 13v7M9 4v11m5-5v9m5-16v9',
  tune: 'M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  pedal: 'M5 18h14q2 0 2-2v-1a2 2 0 0 0-1.5-2L6 7Q3 6 3 9v7q0 2 2 2Zm-2-5 11 5',
  question: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3v.1',
}
export type IconName = keyof typeof paths
export function Icon({name, size=18}: {name:IconName, size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
    strokeWidth={name === 'falls' ? 3 : 1.8}><path d={paths[name]}/></svg>
}
