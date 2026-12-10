// The Circle tab group: one per Circle window, found again after the service worker restarts.
//
// The group's id cannot live only in memory: Chrome stops an idle extension service worker, and a
// fresh one would make a second "Circle" group next to the first. Calls are also queued, because
// createTarget and tabs.onCreated group the same new tab at the same moment.

export const GROUP_TITLE = 'Circle'

/**
 * Returns `group(windowId, tabIds)`. `tabs` / `tabGroups` are chrome.tabs / chrome.tabGroups (or
 * fakes with the same calls: tabGroups.get/query/update, tabs.group/query).
 */
export function tabGrouper({ tabs, tabGroups }) {
  let groupId
  let queue = Promise.resolve()

  async function circleGroup(windowId) {
    if (groupId !== undefined) {
      try {
        const known = await tabGroups.get(groupId)
        if (known.windowId === windowId) return groupId
      } catch {
        // closed
      }
    }
    const found = (await tabGroups.query({ windowId, title: GROUP_TITLE })).map(g => g.id)
    if (found.length === 0) return undefined
    const [keep, ...extra] = found
    // Groups a lost id left behind: their tabs join the first one.
    for (const id of extra) {
      const stray = (await tabs.query({ groupId: id })).map(t => t.id)
      if (stray.length) await tabs.group({ groupId: keep, tabIds: stray })
    }
    return keep
  }

  async function groupNow(windowId, tabIds) {
    const existing = await circleGroup(windowId)
    if (existing !== undefined) {
      groupId = existing
      await tabs.group({ groupId, tabIds })
      return groupId
    }
    groupId = await tabs.group({ tabIds, createProperties: { windowId } })
    await tabGroups.update(groupId, { title: GROUP_TITLE, color: 'blue', collapsed: false })
    return groupId
  }

  return (windowId, tabIds) => {
    const next = queue.then(() => groupNow(windowId, tabIds))
    queue = next.catch(() => {})
    return next
  }
}
