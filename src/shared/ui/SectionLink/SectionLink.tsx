import type { MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'
import { stepsBackTo } from 'shared/lib/historyTrail'

/**
 * A link to a main section. It returns to the section when it is already behind, and otherwise
 * takes the place of the current page, so that the "back" of a phone soon leaves the app.
 */
export const SectionLink = ({ to, ...props }: Omit<LinkProps, 'to' | 'replace' | 'onClick'> & { to: string }) => {
  const navigate = useNavigate()
  const onClick = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const steps = stepsBackTo(to)
    if (!steps) return
    event.preventDefault()
    navigate(-steps)
  }
  return <Link {...props} to={to} replace onClick={onClick} />
}
