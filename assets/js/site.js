// A group can switch pictures, examples or both. Keep the initial example visible without JS.
document.querySelectorAll('[data-switcher]').forEach(group => {
  const buttons = group.querySelectorAll('button[data-view]')
  const views = group.querySelectorAll('[data-panel]')
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
      for (const view of views) view.hidden = view.dataset.panel !== button.dataset.view
    })
  }
  group.querySelector('[data-controls]').hidden = false
})

const contents = document.querySelector('.contents')
const headings = [...document.querySelectorAll('.prose h2[id]:not(#contents)')]
if (contents && headings.length > 1) {
  const sections = contents.querySelector('.sections')
  const details = contents.querySelector('details')
  const compact = matchMedia('(max-width: 960px)')
  const updateMenu = () => { details.open = !compact.matches }
  compact.addEventListener('change', updateMenu)
  updateMenu()
  const links = headings.map(heading => {
    const a = document.createElement('a')
    a.href = '#' + heading.id
    a.textContent = heading.textContent
    a.addEventListener('click', () => {
      if (compact.matches) details.open = false
    })
    sections.append(a)
    return a
  })
  contents.hidden = false
  // Keep the link server’s Markdown contents list as a fallback when scripts are off.
  const fallback = document.querySelector('.prose h2#contents')
  if (fallback && fallback.nextElementSibling?.tagName === 'UL') {
    fallback.nextElementSibling.hidden = true
    fallback.hidden = true
    fallback.removeAttribute('id')
    contents.id = 'contents'
  }

  let current
  function highlight() {
    const active = headings.findLastIndex(h => h.getBoundingClientRect().top <= 145)
    if (current === active) return
    links[current]?.removeAttribute('aria-current')
    current = active
    const link = links[active]
    if (!link) return
    link.setAttribute('aria-current', 'location')
    if (!compact.matches && details.open) {
      const gap = link.getBoundingClientRect().top - sections.getBoundingClientRect().top
      if (gap < 0 || gap + link.offsetHeight > sections.clientHeight) {
        sections.scrollTop += gap - sections.clientHeight / 2
      }
    }
  }
  addEventListener('scroll', highlight, { passive: true })
  addEventListener('resize', highlight)
  highlight()
}
