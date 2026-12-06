import { ArrowUpRight, BriefcaseBusiness, CalendarDays, ClipboardList, UserRound } from 'lucide-react'
import Card from '../components/Card'
import { useAuth } from '../context/AuthContext'

const dashboardDetails = {
  customer: {
    title: 'Your services, all in one place.',
    message: 'When you book a service, your upcoming appointments and updates will appear here.',
    label: 'Customer',
    icon: CalendarDays,
  },
  provider: {
    title: 'Your work starts here.',
    message: 'When service requests are available, you’ll find your work and updates here.',
    label: 'Provider',
    icon: BriefcaseBusiness,
  },
  admin: {
    title: 'A clear view of Sahulat.',
    message: 'Platform activity and management tools will appear here.',
    label: 'Administrator',
    icon: ClipboardList,
  },
}

export default function Dashboard({ role }) {
  const { user } = useAuth()
  const details = dashboardDetails[role]
  const Icon = details.icon

  return (
    <main className="dashboard-page container">
      <div className="dashboard-topline">
        <span>SAHULAT WORKSPACE</span>
        <span className="role-badge"><Icon size={14} /> {details.label}</span>
      </div>
      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-greeting">Welcome back,</p>
          <h1>{user?.name}</h1>
          <p className="dashboard-subtitle">{details.title}</p>
        </div>
        <div className="dashboard-avatar" aria-hidden="true"><UserRound size={25} /></div>
      </section>
      <Card className="dashboard-empty">
        <span className="dashboard-empty__icon"><Icon size={24} /></span>
        <h2>It’s a fresh start.</h2>
        <p>{details.message}</p>
        <span className="dashboard-empty__note">More of Sahulat is on the way <ArrowUpRight size={15} /></span>
      </Card>
    </main>
  )
}
