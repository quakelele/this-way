import { useEffect, useRef } from 'react'

type Params = {
  isFetching: boolean
  hasNextPage: boolean
  fetchNextPage: () => void
  // quranToggle: boolean
}

export const useIntersectionObserver = ({
  isFetching,
  hasNextPage,
  fetchNextPage,
  // quranToggle
}: Params) => {
      const observerRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!observerRef?.current || isFetching || !hasNextPage) return

    const observer = new IntersectionObserver(
      entries => {
        // Several changes may come at once, and the last one is what is seen now.
        if (entries[entries.length - 1].isIntersecting) {
          fetchNextPage()
        }
      },
      {
        root: null,
        rootMargin: '100px',
        threshold: 0,
      }
    )

    observer.observe(observerRef?.current)
    return () => {
      if (observerRef.current) observer.unobserve(observerRef?.current)
    }
  }, [hasNextPage, isFetching, fetchNextPage , ])
  return observerRef
}
