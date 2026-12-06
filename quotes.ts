/** Bundled offline — no network needed. One per day, chosen by date. */
export interface Quote {
  id: string
  text: string
  author: string
}

const Q: [string, string][] = [
  ['We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant'],
  ['The impediment to action advances action. What stands in the way becomes the way.', 'Marcus Aurelius'],
  ['Waste no more time arguing what a good person should be. Be one.', 'Marcus Aurelius'],
  ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus'],
  ['Well begun is half done.', 'Aristotle'],
  ['Concentrate all your thoughts upon the work at hand. The sun’s rays do not burn until brought to a focus.', 'Alexander Graham Bell'],
  ['You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear'],
  ['Every action you take is a vote for the type of person you wish to become.', 'James Clear'],
  ['Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier'],
  ['Focus is a matter of deciding what things you’re not going to do.', 'John Carmack'],
  ['Don’t watch the clock; do what it does. Keep going.', 'Sam Levenson'],
  ['What you do every day matters more than what you do once in a while.', 'Gretchen Rubin'],
  ['Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'],
  ['Discipline is the bridge between goals and accomplishment.', 'Jim Rohn'],
  ['Either you run the day or the day runs you.', 'Jim Rohn'],
  ['Motivation is what gets you started. Habit is what keeps you going.', 'Jim Ryun'],
  ['Small deeds done are better than great deeds planned.', 'Peter Marshall'],
  ['Make each day your masterpiece.', 'John Wooden'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['Lost time is never found again.', 'Benjamin Franklin'],
  ['Little by little, one travels far.', 'Proverb'],
  ['The best time to plant a tree was twenty years ago. The second best time is now.', 'Proverb'],
  ['Amateurs sit and wait for inspiration. The rest of us just get up and go to work.', 'Stephen King'],
  ['Do the hard jobs first. The easy jobs will take care of themselves.', 'Dale Carnegie'],
  ['Patience and perseverance have a magical effect before which difficulties disappear.', 'John Quincy Adams'],
  ['No one is free who is not master of themselves.', 'Epictetus'],
  ['Slow progress is still progress.', 'Unknown'],
  ['Be stubborn about your goals and flexible about your methods.', 'Unknown'],
  ['Done is better than perfect.', 'Sheryl Sandberg'],
  ['The way to get started is to quit talking and begin doing.', 'Walt Disney'],
  ['One small step today is still a step forward.', 'Unknown'],
  ['Clarity comes from action, not thought.', 'Unknown'],
]

export const QUOTES: Quote[] = Q.map(([text, author], i) => ({ id: `q${i + 1}`, text, author }))

export function quoteOfDay(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0)
  const doy = Math.floor((d.getTime() - start.getTime()) / 86400000)
  return QUOTES[(doy * 7 + d.getFullYear()) % QUOTES.length]
}
