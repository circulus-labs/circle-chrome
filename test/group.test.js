// The Circle tab group against a fake chrome.tabs / chrome.tabGroups.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GROUP_TITLE, tabGrouper } from '../src/group.js'

function fakeChrome() {
  const groups = new Map() // id -> { id, windowId, title }
  const tabGroupOf = new Map() // tabId -> groupId
  let next = 1
  const tick = () => new Promise(r => setTimeout(r, 2))
  const tabs = {
    async group({ groupId, tabIds, createProperties }) {
      await tick()
      if (groupId === undefined) {
        groupId = next++
        groups.set(groupId, { id: groupId, windowId: createProperties.windowId, title: '' })
      }
      for (const t of tabIds) tabGroupOf.set(t, groupId)
      return groupId
    },
    async query({ groupId }) {
      return [...tabGroupOf].filter(([, g]) => g === groupId).map(([id]) => ({ id }))
    },
  }
  const tabGroups = {
    async get(id) {
      const g = groups.get(id)
      if (!g || ![...tabGroupOf.values()].includes(id)) throw new Error('No group with id')
      return g
    },
    async query({ windowId, title }) {
      return [...groups.values()].filter(g => g.windowId === windowId && g.title === title && [...tabGroupOf.values()].includes(g.id))
    },
    async update(id, props) {
      await tick()
      Object.assign(groups.get(id), props)
    },
  }
  const circleGroups = () => new Set([...tabGroupOf.values()].filter(id => groups.get(id).title === GROUP_TITLE))
  return { tabs, tabGroups, groups, tabGroupOf, circleGroups }
}

test('two groupings at the same moment make one Circle group', async () => {
  const chrome = fakeChrome()
  const group = tabGrouper(chrome)
  await Promise.all([group(1, [10]), group(1, [10]), group(1, [11])])
  assert.equal(chrome.circleGroups().size, 1)
})

test('a restarted service worker finds the Circle group again', async () => {
  const chrome = fakeChrome()
  await tabGrouper(chrome)(1, [10])
  // A fresh worker: a new grouper with no id in memory.
  await tabGrouper(chrome)(1, [11])
  assert.equal(chrome.circleGroups().size, 1)
  assert.equal(chrome.tabGroupOf.get(10), chrome.tabGroupOf.get(11))
})

test('Circle groups left from before are merged into one', async () => {
  const chrome = fakeChrome()
  // Three groups, as the old extension could leave them.
  for (const tab of [10, 11, 12]) {
    const id = await chrome.tabs.group({ tabIds: [tab], createProperties: { windowId: 1 } })
    await chrome.tabGroups.update(id, { title: GROUP_TITLE })
  }
  assert.equal(chrome.circleGroups().size, 3)
  await tabGrouper(chrome)(1, [13])
  assert.equal(chrome.circleGroups().size, 1)
})

test("a group in another window, or the user's own group, is left alone", async () => {
  const chrome = fakeChrome()
  const mine = await chrome.tabs.group({ tabIds: [5], createProperties: { windowId: 1 } })
  await chrome.tabGroups.update(mine, { title: 'Work' })
  const other = await chrome.tabs.group({ tabIds: [6], createProperties: { windowId: 2 } })
  await chrome.tabGroups.update(other, { title: GROUP_TITLE })
  const id = await tabGrouper(chrome)(1, [10])
  assert.notEqual(id, mine)
  assert.notEqual(id, other)
  assert.equal(chrome.tabGroupOf.get(5), mine)
  assert.equal(chrome.tabGroupOf.get(6), other)
})
