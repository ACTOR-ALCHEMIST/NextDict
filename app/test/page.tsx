import Link from 'next/link'

export default function TestPage() {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Test Page</h1>
      <p>If you can see this, the basic Next.js routing is working.</p>
      <p>Try accessing: <Link href="/">http://localhost:3000/</Link></p>
    </div>
  )
}