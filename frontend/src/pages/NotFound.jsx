import { Link } from 'react-router-dom'
import Button from '../components/Button'

export default function NotFound() {
  return (
    <main className="not-found container">
      <span className="not-found__code">404</span>
      <h1>This page took a wrong turn.</h1>
      <p>Let’s get you back to somewhere useful.</p>
      <Link to="/"><Button>Back to home</Button></Link>
    </main>
  )
}
