import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { ListenDesk } from 'widgets/ListenDesk/ui/ListenDesk'
import { ListenList } from 'widgets/ListenList/ui/ListenList'

// A phone on its side is wide enough too, but too low for the three columns.
export const ListenPage = () =>
  useMediaQuery('(min-width: 1024px), (min-width: 768px) and (min-height: 500px)') ? <ListenDesk /> : <ListenList />
