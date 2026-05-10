import {
  File, FileText, FileImage, FileVideo, FileAudio, FileCode,
  FileArchive, FileSpreadsheet, Folder
} from 'lucide-react'

const ext2cat: Record<string, string> = {
  jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', ico: 'image',
  mp4: 'video', mkv: 'video', webm: 'video', avi: 'video', mov: 'video', flv: 'video',
  mp3: 'audio', flac: 'audio', ogg: 'audio', wav: 'audio', aac: 'audio', m4a: 'audio', opus: 'audio',
  pdf: 'pdf', txt: 'text', md: 'text', log: 'text', csv: 'text',
  js: 'code', ts: 'code', tsx: 'code', jsx: 'code', py: 'code', go: 'code', rs: 'code', java: 'code',
  c: 'code', cpp: 'code', h: 'code', css: 'code', html: 'code', xml: 'code', json: 'code', yaml: 'code', yml: 'code',
  sh: 'code', bat: 'code', ps1: 'code',
  zip: 'archive', tar: 'archive', gz: 'archive', bz2: 'archive', xz: 'archive', rar: 'archive', '7z': 'archive',
  xlsx: 'sheet', xls: 'sheet', ods: 'sheet',
  doc: 'text', docx: 'text', odt: 'text',
}

interface Props {
  name: string
  isDir?: boolean
  size?: number
}

export default function FileIcon({ name, isDir, size = 16 }: Props) {
  if (isDir) return <Folder size={size} className="text-amber-400" />

  const ext = name.split('.').pop()?.toLowerCase() || ''
  const cat = ext2cat[ext] || 'file'

  switch (cat) {
    case 'image': return <FileImage size={size} className="text-purple-400" />
    case 'video': return <FileVideo size={size} className="text-blue-400" />
    case 'audio': return <FileAudio size={size} className="text-green-400" />
    case 'code': return <FileCode size={size} className="text-orange-400" />
    case 'archive': return <FileArchive size={size} className="text-red-400" />
    case 'sheet': return <FileSpreadsheet size={size} className="text-emerald-500" />
    case 'text': case 'pdf': return <FileText size={size} className="text-gray-400" />
    default: return <File size={size} className="text-gray-400" />
  }
}
