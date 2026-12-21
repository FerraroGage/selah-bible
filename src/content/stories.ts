// Curated stories of the Bible, in rough chronological order of the events they describe.
// Every reference is checked against the shipped texts by `npm run check:content`.

export type Kind = 'story' | 'parable' | 'miracle' | 'poem' | 'teaching';
export type Theme =
  | 'anxiety' | 'sadness' | 'suffering' | 'strength' | 'grief' | 'fear' | 'loneliness' | 'guilt'
  | 'anger' | 'doubt' | 'gratitude' | 'waiting' | 'courage' | 'forgiveness' | 'hope' | 'purpose'
  | 'provision' | 'faith' | 'love' | 'temptation' | 'family' | 'wisdom';

export interface Story {
  id: string;
  title: string;
  ref: string;          // "GEN 1:1-2:3" or several joined with "; "
  kind: Kind;
  era: Era;
  people: string[];
  themes: Theme[];
  summary: string;
}

export type Era =
  | 'Beginnings' | 'Patriarchs' | 'Exodus' | 'Conquest & Judges' | 'Kingdom' | 'Prophets & Kings'
  | 'Exile & Return' | 'Life of Jesus' | 'Teachings of Jesus' | 'The Early Church' | 'The Promise Ahead';

export const ERAS: { name: Era; span: string; blurb: string }[] = [
  { name: 'Beginnings', span: 'Genesis 1–11', blurb: 'Creation, the fall and the flood.' },
  { name: 'Patriarchs', span: 'c. 2000–1700 BC', blurb: 'Abraham, Isaac, Jacob, Joseph and Job.' },
  { name: 'Exodus', span: 'c. 1450–1400 BC', blurb: 'Moses, freedom from Egypt and the long walk home.' },
  { name: 'Conquest & Judges', span: 'c. 1400–1050 BC', blurb: 'Joshua, Deborah, Gideon, Samson and Ruth.' },
  { name: 'Kingdom', span: 'c. 1050–930 BC', blurb: 'Samuel, Saul, David and Solomon.' },
  { name: 'Prophets & Kings', span: 'c. 930–586 BC', blurb: 'Elijah, Elisha, Jonah, Isaiah and the divided kingdom.' },
  { name: 'Exile & Return', span: 'c. 600–430 BC', blurb: 'Daniel in Babylon, Esther in Persia, Nehemiah rebuilding.' },
  { name: 'Life of Jesus', span: 'c. 5 BC–AD 30', blurb: 'From the manger to the empty tomb.' },
  { name: 'Teachings of Jesus', span: 'The Gospels', blurb: 'The parables and sermons Jesus taught.' },
  { name: 'The Early Church', span: 'c. AD 30–60', blurb: 'Pentecost, Peter, Paul and the spread of the good news.' },
  { name: 'The Promise Ahead', span: 'Revelation', blurb: 'A new heaven and a new earth.' },
];

const s = (
  id: string, title: string, ref: string, kind: Kind, era: Era, people: string[], themes: Theme[], summary: string,
): Story => ({ id, title, ref, kind, era, people, themes, summary });

export const STORIES: Story[] = [
  // Beginnings
  s('creation', 'In the Beginning', 'GEN 1:1-2:3', 'story', 'Beginnings', [], ['purpose', 'gratitude'], 'God speaks the world into being and calls it very good.'),
  s('eden', 'The Garden of Eden', 'GEN 2:4-25', 'story', 'Beginnings', ['Adam', 'Eve'], ['purpose', 'love'], 'God forms the first man and woman and places them in a garden.'),
  s('fall', 'The Fall', 'GEN 3:1-24', 'story', 'Beginnings', ['Adam', 'Eve'], ['temptation', 'guilt'], 'A serpent’s question, a forbidden fruit, and the first hiding from God.'),
  s('cain-abel', 'Cain and Abel', 'GEN 4:1-16', 'story', 'Beginnings', ['Cain', 'Abel'], ['anger', 'guilt', 'family'], 'Jealousy grows into the first murder, and God still marks Cain for protection.'),
  s('flood', 'Noah and the Flood', 'GEN 6:9-9:17', 'story', 'Beginnings', ['Noah'], ['faith', 'hope'], 'Noah builds an ark, rides out the flood, and sees the rainbow of promise.'),
  s('babel', 'The Tower of Babel', 'GEN 11:1-9', 'story', 'Beginnings', [], ['purpose'], 'People build a tower to make a name for themselves, and God scatters their languages.'),

  // Patriarchs
  s('call-abram', 'The Call of Abram', 'GEN 12:1-9', 'story', 'Patriarchs', ['Abraham'], ['faith', 'purpose', 'courage'], 'God tells Abram to leave everything he knows, and he goes.'),
  s('stars', 'Count the Stars', 'GEN 15:1-6', 'story', 'Patriarchs', ['Abraham'], ['waiting', 'faith', 'hope'], 'Still childless, Abram is told to look up and count the stars.'),
  s('hagar', 'The God Who Sees', 'GEN 16:1-16; GEN 21:8-21', 'story', 'Patriarchs', ['Hagar', 'Ishmael', 'Abraham', 'Sarah'], ['loneliness', 'suffering', 'hope'], 'A runaway servant alone in the desert meets the God who sees her.'),
  s('sodom-plea', 'Abraham Pleads for a City', 'GEN 18:16-33', 'story', 'Patriarchs', ['Abraham'], ['faith', 'love'], 'Abraham bargains with God for the lives of the righteous in Sodom.'),
  s('isaac-born', 'Sarah Laughs', 'GEN 18:1-15; GEN 21:1-7', 'story', 'Patriarchs', ['Sarah', 'Abraham', 'Isaac'], ['waiting', 'hope', 'gratitude'], 'At ninety, Sarah laughs at a promise, then laughs again holding her son.'),
  s('binding-isaac', 'Abraham and Isaac on the Mountain', 'GEN 22:1-19', 'story', 'Patriarchs', ['Abraham', 'Isaac'], ['faith', 'provision'], 'A test on Mount Moriah ends with a ram in the thicket: “The LORD will provide.”'),
  s('rebekah', 'A Bride at the Well', 'GEN 24:1-67', 'story', 'Patriarchs', ['Rebekah', 'Isaac'], ['love', 'faith', 'family'], 'A servant prays for a sign and finds Rebekah drawing water for his camels.'),
  s('birthright', 'Esau Sells His Birthright', 'GEN 25:19-34', 'story', 'Patriarchs', ['Jacob', 'Esau'], ['temptation', 'family'], 'A hungry brother trades his future for a bowl of stew.'),
  s('stolen-blessing', 'The Stolen Blessing', 'GEN 27:1-40', 'story', 'Patriarchs', ['Jacob', 'Esau', 'Rebekah', 'Isaac'], ['guilt', 'family'], 'Jacob disguises himself to take the blessing meant for his brother.'),
  s('jacobs-ladder', 'Jacob’s Ladder', 'GEN 28:10-22', 'story', 'Patriarchs', ['Jacob'], ['loneliness', 'hope', 'fear'], 'Alone and on the run, Jacob dreams of a stairway to heaven.'),
  s('jacob-wrestles', 'Jacob Wrestles with God', 'GEN 32:22-32', 'story', 'Patriarchs', ['Jacob'], ['fear', 'strength'], 'All night Jacob wrestles a stranger and will not let go without a blessing.'),
  s('brothers-reunite', 'Jacob and Esau Meet Again', 'GEN 33:1-11', 'story', 'Patriarchs', ['Jacob', 'Esau'], ['forgiveness', 'family'], 'Expecting revenge, Jacob is met with an embrace.'),
  s('joseph-sold', 'Joseph and His Brothers', 'GEN 37:1-36', 'story', 'Patriarchs', ['Joseph', 'Jacob'], ['suffering', 'family'], 'A favored son with big dreams is sold by his brothers into slavery.'),
  s('joseph-prison', 'Joseph in Prison', 'GEN 39:1-23', 'story', 'Patriarchs', ['Joseph'], ['temptation', 'suffering', 'strength'], 'Falsely accused and forgotten, Joseph finds that the LORD is with him.'),
  s('pharaohs-dreams', 'Joseph Interprets Pharaoh’s Dreams', 'GEN 41:1-57', 'story', 'Patriarchs', ['Joseph'], ['waiting', 'purpose', 'wisdom'], 'After years in a cell, Joseph is raised to rule Egypt in a single day.'),
  s('joseph-revealed', 'I Am Joseph', 'GEN 45:1-15', 'story', 'Patriarchs', ['Joseph'], ['forgiveness', 'family', 'grief'], 'Joseph reveals himself to the brothers who sold him, and weeps.'),
  s('meant-for-good', 'You Meant It for Evil', 'GEN 50:15-21', 'story', 'Patriarchs', ['Joseph'], ['forgiveness', 'hope'], '“You meant evil against me, but God meant it for good.”'),
  s('job-suffers', 'The Suffering of Job', 'JOB 1:1-2:13', 'story', 'Patriarchs', ['Job'], ['suffering', 'grief', 'faith'], 'A good man loses everything, and his friends sit with him in silence for seven days.'),
  s('god-answers-job', 'God Answers Job from the Storm', 'JOB 38:1-18', 'poem', 'Patriarchs', ['Job'], ['suffering', 'doubt'], '“Where were you when I laid the foundations of the earth?”'),
  s('job-restored', 'Job Restored', 'JOB 42:1-17', 'story', 'Patriarchs', ['Job'], ['hope', 'suffering'], 'Job prays for his friends, and the LORD restores his fortunes.'),

  // Exodus
  s('baby-moses', 'A Baby in a Basket', 'EXO 2:1-10', 'story', 'Exodus', ['Moses', 'Miriam'], ['courage', 'fear', 'family'], 'A mother hides her son in the reeds of the Nile, and Pharaoh’s daughter finds him.'),
  s('burning-bush', 'The Burning Bush', 'EXO 3:1-4:17', 'story', 'Exodus', ['Moses'], ['purpose', 'fear', 'doubt'], 'God calls a reluctant shepherd from a bush that burns but is not consumed.'),
  s('passover', 'The First Passover', 'EXO 12:1-42', 'story', 'Exodus', ['Moses'], ['faith', 'hope'], 'Blood on the doorposts, bread without yeast, and a night of deliverance.'),
  s('red-sea', 'Crossing the Red Sea', 'EXO 14:1-31', 'miracle', 'Exodus', ['Moses'], ['fear', 'courage', 'faith'], '“The LORD will fight for you; you need only to be still.”'),
  s('manna', 'Bread from Heaven', 'EXO 16:1-36', 'miracle', 'Exodus', ['Moses'], ['provision', 'anxiety'], 'In the wilderness God sends manna each morning, enough for each day.'),
  s('raised-hands', 'Aaron and Hur Hold Up Moses’ Hands', 'EXO 17:8-16', 'story', 'Exodus', ['Moses', 'Joshua'], ['strength', 'loneliness'], 'When Moses grows tired, his friends hold up his arms until sunset.'),
  s('ten-commandments', 'The Ten Commandments', 'EXO 19:16-20:21', 'story', 'Exodus', ['Moses'], ['wisdom', 'purpose'], 'Thunder on Mount Sinai as God gives the law to his people.'),
  s('golden-calf', 'The Golden Calf', 'EXO 32:1-35', 'story', 'Exodus', ['Moses', 'Aaron'], ['temptation', 'guilt', 'waiting'], 'Tired of waiting, the people make a god they can see.'),
  s('glory-passes', 'Show Me Your Glory', 'EXO 33:12-34:9', 'story', 'Exodus', ['Moses'], ['faith', 'hope', 'forgiveness'], 'Moses asks to see God, and hears him proclaim his own name: compassionate and gracious.'),
  s('twelve-spies', 'The Twelve Spies', 'NUM 13:17-14:10', 'story', 'Exodus', ['Joshua', 'Caleb', 'Moses'], ['fear', 'courage', 'faith'], 'Ten spies see giants; two see a land God has promised.'),
  s('bronze-serpent', 'The Bronze Serpent', 'NUM 21:4-9', 'miracle', 'Exodus', ['Moses'], ['hope', 'guilt'], 'Bitten Israelites look to a serpent on a pole and live.'),
  s('balaam', 'Balaam’s Donkey', 'NUM 22:21-35', 'story', 'Exodus', ['Balaam'], ['wisdom'], 'A donkey sees an angel that a prophet cannot, and speaks up.'),
  s('moses-death', 'Moses Sees the Promised Land', 'DEU 34:1-12', 'story', 'Exodus', ['Moses', 'Joshua'], ['grief', 'hope'], 'From Mount Nebo, Moses looks over the land, and the people mourn him thirty days.'),

  // Conquest & Judges
  s('be-strong', 'Be Strong and Courageous', 'JOS 1:1-9', 'teaching', 'Conquest & Judges', ['Joshua'], ['courage', 'fear', 'strength'], 'God commissions Joshua: “Do not be afraid; do not be discouraged, for the LORD your God is with you wherever you go.”'),
  s('rahab', 'Rahab and the Spies', 'JOS 2:1-24', 'story', 'Conquest & Judges', ['Rahab', 'Joshua'], ['courage', 'faith'], 'An outsider in Jericho hides two spies and hangs a scarlet cord from her window.'),
  s('jordan', 'Crossing the Jordan', 'JOS 3:1-17', 'miracle', 'Conquest & Judges', ['Joshua'], ['faith', 'courage'], 'The river stops when the priests step into the water.'),
  s('jericho', 'The Walls of Jericho', 'JOS 6:1-27', 'miracle', 'Conquest & Judges', ['Joshua', 'Rahab'], ['faith', 'waiting'], 'Seven days of marching, one great shout, and the walls fall.'),
  s('deborah', 'Deborah and Barak', 'JDG 4:1-24', 'story', 'Conquest & Judges', ['Deborah', 'Barak', 'Jael'], ['courage', 'strength'], 'A prophetess judges Israel and leads them to victory.'),
  s('gideon-called', 'Gideon and the Fleece', 'JDG 6:11-40', 'story', 'Conquest & Judges', ['Gideon'], ['fear', 'doubt', 'purpose'], 'Hiding in a winepress, the least in his family is called a mighty warrior.'),
  s('gideon-300', 'Gideon’s Three Hundred', 'JDG 7:1-25', 'story', 'Conquest & Judges', ['Gideon'], ['courage', 'faith'], 'God shrinks Gideon’s army so no one can boast; trumpets and torches win the night.'),
  s('samson', 'Samson and Delilah', 'JDG 16:4-31', 'story', 'Conquest & Judges', ['Samson', 'Delilah'], ['temptation', 'strength', 'guilt'], 'A strong man’s secret is betrayed, and in the end he prays for strength one last time.'),
  s('ruth-naomi', 'Where You Go, I Will Go', 'RUT 1:1-22', 'story', 'Conquest & Judges', ['Ruth', 'Naomi'], ['grief', 'love', 'loneliness'], 'Widowed and bitter, Naomi heads home, and Ruth refuses to leave her.'),
  s('ruth-boaz', 'Ruth in the Field of Boaz', 'RUT 2:1-23', 'story', 'Conquest & Judges', ['Ruth', 'Boaz', 'Naomi'], ['provision', 'love'], 'A foreign widow gleans leftover grain and finds unexpected kindness.'),
  s('redeemer', 'The Redeemer', 'RUT 4:1-22', 'story', 'Conquest & Judges', ['Ruth', 'Boaz', 'Naomi'], ['hope', 'family', 'love'], 'Boaz redeems Ruth, and Naomi holds a grandson in the line of David.'),

  // Kingdom
  s('hannah', 'Hannah’s Prayer', '1SA 1:1-28', 'story', 'Kingdom', ['Hannah', 'Samuel'], ['sadness', 'waiting', 'anxiety'], 'Deeply troubled and childless, Hannah pours out her soul before the LORD.'),
  s('samuel-hears', 'Speak, for Your Servant Is Listening', '1SA 3:1-21', 'story', 'Kingdom', ['Samuel', 'Eli'], ['purpose'], 'A boy in the temple hears his name called in the night.'),
  s('david-anointed', 'David Anointed', '1SA 16:1-13', 'story', 'Kingdom', ['David', 'Samuel'], ['purpose', 'hope'], '“Man looks at the outward appearance, but the LORD looks at the heart.”'),
  s('goliath', 'David and Goliath', '1SA 17:1-58', 'story', 'Kingdom', ['David', 'Goliath', 'Saul'], ['courage', 'fear', 'faith'], 'A shepherd boy with a sling faces the giant no soldier would fight.'),
  s('jonathan', 'David and Jonathan', '1SA 20:1-42', 'story', 'Kingdom', ['David', 'Jonathan'], ['love', 'loneliness', 'grief'], 'A prince risks his father’s anger to protect his friend.'),
  s('spares-saul', 'David Spares Saul', '1SA 24:1-22', 'story', 'Kingdom', ['David', 'Saul'], ['anger', 'forgiveness'], 'In a dark cave, David has his enemy at his mercy and lets him go.'),
  s('abigail', 'Abigail’s Wisdom', '1SA 25:2-35', 'story', 'Kingdom', ['Abigail', 'David'], ['anger', 'wisdom', 'courage'], 'A wise woman rides out to stop David from taking revenge.'),
  s('ziklag', 'David Finds Strength in God', '1SA 30:1-20', 'story', 'Kingdom', ['David'], ['strength', 'grief', 'suffering'], 'When everything is lost and his men turn on him, David strengthens himself in the LORD.'),
  s('dancing', 'David Dances Before the LORD', '2SA 6:12-23', 'story', 'Kingdom', ['David', 'Michal'], ['gratitude'], 'The ark comes to Jerusalem, and the king dances with all his might.'),
  s('mephibosheth', 'A Seat at the King’s Table', '2SA 9:1-13', 'story', 'Kingdom', ['David', 'Mephibosheth'], ['love', 'loneliness', 'hope'], 'David seeks out Jonathan’s disabled son and gives him a place at his table for life.'),
  s('bathsheba', 'David and Bathsheba', '2SA 11:1-27', 'story', 'Kingdom', ['David', 'Bathsheba', 'Uriah'], ['temptation', 'guilt'], 'A king on a rooftop, a sin covered by another.'),
  s('nathan', 'You Are the Man', '2SA 12:1-25', 'story', 'Kingdom', ['David', 'Nathan'], ['guilt', 'forgiveness', 'grief'], 'A prophet’s story confronts the king, and David confesses.'),
  s('psalm-51', 'Create in Me a Clean Heart', 'PSA 51:1-17', 'poem', 'Kingdom', ['David'], ['guilt', 'forgiveness'], 'David’s prayer of confession after Nathan came to him.'),
  s('shepherd', 'The LORD Is My Shepherd', 'PSA 23:1-6', 'poem', 'Kingdom', ['David'], ['fear', 'grief', 'anxiety', 'provision'], 'Green pastures, still waters, and a table in the valley of the shadow.'),
  s('solomon-wisdom', 'Solomon Asks for Wisdom', '1KI 3:1-28', 'story', 'Kingdom', ['Solomon'], ['wisdom', 'purpose'], 'Offered anything, the young king asks for an understanding heart.'),

  // Prophets & Kings
  s('ravens', 'Elijah Fed by Ravens', '1KI 17:1-16', 'miracle', 'Prophets & Kings', ['Elijah'], ['provision', 'anxiety'], 'In a drought, ravens bring bread, and a widow’s flour jar never runs out.'),
  s('widows-son', 'Elijah and the Widow’s Son', '1KI 17:17-24', 'miracle', 'Prophets & Kings', ['Elijah'], ['grief', 'hope'], 'Elijah carries a widow’s dead son upstairs and cries out to God.'),
  s('carmel', 'Fire on Mount Carmel', '1KI 18:20-40', 'miracle', 'Prophets & Kings', ['Elijah'], ['courage', 'faith'], 'One prophet against four hundred fifty, and fire falls from heaven.'),
  s('broom-tree', 'Elijah Under the Broom Tree', '1KI 19:1-18', 'story', 'Prophets & Kings', ['Elijah'], ['sadness', 'fear', 'loneliness', 'strength'], 'Exhausted and wanting to die, Elijah is given sleep, food, and a gentle whisper.'),
  s('widows-oil', 'The Widow’s Oil', '2KI 4:1-7', 'miracle', 'Prophets & Kings', ['Elisha'], ['provision', 'anxiety'], 'A widow in debt pours one jar of oil into every jar she can borrow.'),
  s('shunammite', 'The Shunammite’s Son', '2KI 4:8-37', 'miracle', 'Prophets & Kings', ['Elisha'], ['grief', 'faith'], 'A woman who would not let go of hope, and a boy brought back to life.'),
  s('naaman', 'Naaman Is Healed', '2KI 5:1-19', 'miracle', 'Prophets & Kings', ['Naaman', 'Elisha'], ['faith', 'hope'], 'A proud general is told to wash seven times in the Jordan.'),
  s('chariots', 'Horses and Chariots of Fire', '2KI 6:8-23', 'miracle', 'Prophets & Kings', ['Elisha'], ['fear', 'courage'], '“Those who are with us are more than those who are with them.”'),
  s('battle-not-yours', 'The Battle Is Not Yours', '2CH 20:1-30', 'story', 'Prophets & Kings', ['Jehoshaphat'], ['fear', 'anxiety', 'faith'], 'Facing an army, a king admits, “We do not know what to do, but our eyes are upon You.”'),
  s('hezekiah', 'Hezekiah’s Prayer', '2KI 20:1-11', 'story', 'Prophets & Kings', ['Hezekiah', 'Isaiah'], ['sadness', 'hope'], 'A dying king turns his face to the wall and weeps, and God adds fifteen years.'),
  s('jonah-runs', 'Jonah Runs from God', 'JON 1:1-2:10', 'story', 'Prophets & Kings', ['Jonah'], ['fear', 'guilt', 'hope'], 'A prophet boards a ship the wrong way and prays from the belly of a fish.'),
  s('nineveh', 'Jonah and Nineveh', 'JON 3:1-4:11', 'story', 'Prophets & Kings', ['Jonah'], ['anger', 'forgiveness'], 'A whole city repents, and the prophet sulks under a withered plant.'),
  s('isaiah-call', 'Here Am I, Send Me', 'ISA 6:1-8', 'story', 'Prophets & Kings', ['Isaiah'], ['purpose', 'guilt'], 'Isaiah sees the LORD high and lifted up, and answers the call.'),
  s('potter', 'The Potter’s House', 'JER 18:1-12', 'teaching', 'Prophets & Kings', ['Jeremiah'], ['hope', 'purpose'], 'A ruined pot is reshaped on the wheel.'),
  s('josiah', 'Josiah Finds the Book', '2KI 22:1-20', 'story', 'Prophets & Kings', ['Josiah'], ['purpose', 'guilt'], 'A boy king hears the lost law read aloud and tears his robes.'),

  // Exile & Return
  s('daniel-food', 'Daniel’s Choice', 'DAN 1:1-21', 'story', 'Exile & Return', ['Daniel'], ['courage', 'temptation'], 'Far from home, four young men quietly refuse the king’s food.'),
  s('furnace', 'The Fiery Furnace', 'DAN 3:1-30', 'miracle', 'Exile & Return', ['Shadrach', 'Meshach', 'Abednego'], ['courage', 'fear', 'faith'], 'Three friends refuse to bow: “But even if He does not…” A fourth man walks in the fire.'),
  s('writing-wall', 'The Writing on the Wall', 'DAN 5:1-31', 'story', 'Exile & Return', ['Daniel', 'Belshazzar'], ['wisdom'], 'A hand appears at a king’s feast, and Daniel reads its message.'),
  s('lions-den', 'Daniel in the Lions’ Den', 'DAN 6:1-28', 'miracle', 'Exile & Return', ['Daniel'], ['courage', 'faith', 'fear'], 'Daniel prays with his windows open and spends the night with lions.'),
  s('dry-bones', 'The Valley of Dry Bones', 'EZK 37:1-14', 'story', 'Exile & Return', ['Ezekiel'], ['hope', 'sadness'], '“Can these bones live?” Breath comes into a valley of the dead.'),
  s('esther', 'For Such a Time as This', 'EST 4:1-5:8', 'story', 'Exile & Return', ['Esther', 'Mordecai'], ['courage', 'fear', 'purpose'], 'A queen risks her life to speak for her people: “If I perish, I perish.”'),
  s('nehemiah', 'Nehemiah Rebuilds the Wall', 'NEH 2:1-20; NEH 4:1-23', 'story', 'Exile & Return', ['Nehemiah'], ['strength', 'purpose', 'courage'], 'A cupbearer’s sad face leads to the rebuilding of Jerusalem’s walls.'),

  // Life of Jesus
  s('annunciation', 'The Angel Visits Mary', 'LUK 1:26-38', 'story', 'Life of Jesus', ['Mary', 'Gabriel'], ['faith', 'fear', 'purpose'], 'An angel brings impossible news, and Mary answers, “I am the Lord’s servant.”'),
  s('magnificat', 'Mary’s Song', 'LUK 1:39-56', 'poem', 'Life of Jesus', ['Mary', 'Elizabeth'], ['gratitude', 'hope'], 'Two expectant mothers meet, and Mary sings of a God who lifts up the humble.'),
  s('nativity', 'The Birth of Jesus', 'LUK 2:1-20', 'story', 'Life of Jesus', ['Jesus', 'Mary', 'Joseph'], ['hope', 'gratitude'], 'No room at the inn, a manger, and angels singing to shepherds.'),
  s('magi', 'The Wise Men', 'MAT 2:1-12', 'story', 'Life of Jesus', ['Jesus', 'Mary'], ['faith'], 'Travelers from the east follow a star to worship a child.'),
  s('boy-jesus', 'The Boy Jesus at the Temple', 'LUK 2:41-52', 'story', 'Life of Jesus', ['Jesus', 'Mary', 'Joseph'], ['family', 'anxiety'], 'Lost for three days, twelve-year-old Jesus is found in his Father’s house.'),
  s('baptism', 'The Baptism of Jesus', 'MAT 3:13-17', 'story', 'Life of Jesus', ['Jesus', 'John the Baptist'], ['purpose', 'love'], 'The heavens open: “This is my beloved Son, in whom I am well pleased.”'),
  s('temptation', 'Temptation in the Wilderness', 'MAT 4:1-11', 'story', 'Life of Jesus', ['Jesus'], ['temptation', 'strength'], 'Forty days of fasting, and three temptations answered with Scripture.'),
  s('fishers', 'Fishers of Men', 'LUK 5:1-11', 'miracle', 'Life of Jesus', ['Jesus', 'Peter'], ['purpose', 'guilt'], 'After a night of empty nets, Peter lets down the nets once more.'),
  s('cana', 'Water into Wine', 'JHN 2:1-11', 'miracle', 'Life of Jesus', ['Jesus', 'Mary'], ['provision', 'gratitude'], 'At a wedding that runs dry, Jesus performs his first sign.'),
  s('nicodemus', 'Nicodemus Comes by Night', 'JHN 3:1-21', 'story', 'Life of Jesus', ['Jesus', 'Nicodemus'], ['doubt', 'love', 'hope'], 'A teacher’s quiet questions, and “For God so loved the world.”'),
  s('well', 'The Woman at the Well', 'JHN 4:1-42', 'story', 'Life of Jesus', ['Jesus'], ['loneliness', 'guilt', 'hope'], 'At noon, alone at a well, a woman meets someone who knows everything she has done.'),
  s('roof', 'Friends Through the Roof', 'MRK 2:1-12', 'miracle', 'Life of Jesus', ['Jesus'], ['faith', 'love', 'forgiveness'], 'Four friends dig through a roof to lower a paralyzed man to Jesus.'),
  s('storm', 'Jesus Calms the Storm', 'MRK 4:35-41', 'miracle', 'Life of Jesus', ['Jesus', 'Peter'], ['fear', 'anxiety', 'faith'], '“Teacher, don’t you care?” Jesus speaks, and the wind and waves obey.'),
  s('legion', 'The Man Among the Tombs', 'MRK 5:1-20', 'miracle', 'Life of Jesus', ['Jesus'], ['suffering', 'loneliness', 'hope'], 'A man no chains could hold is found clothed and in his right mind.'),
  s('jairus', 'Jairus’ Daughter and the Woman Who Touched His Cloak', 'MRK 5:21-43', 'miracle', 'Life of Jesus', ['Jesus', 'Jairus'], ['faith', 'fear', 'suffering', 'grief'], '“Do not be afraid; only believe.” Two people healed on the same road.'),
  s('five-thousand', 'Feeding the Five Thousand', 'JHN 6:1-14', 'miracle', 'Life of Jesus', ['Jesus', 'Andrew', 'Philip'], ['provision', 'anxiety'], 'A boy’s five loaves and two fish feed a crowd, with twelve baskets left over.'),
  s('water-walk', 'Walking on Water', 'MAT 14:22-33', 'miracle', 'Life of Jesus', ['Jesus', 'Peter'], ['fear', 'doubt', 'faith'], 'Peter steps out of the boat, starts to sink, and is caught.'),
  s('canaanite', 'Even the Dogs Eat the Crumbs', 'MAT 15:21-28', 'story', 'Life of Jesus', ['Jesus'], ['faith', 'courage'], 'A desperate mother refuses to give up asking.'),
  s('transfiguration', 'The Transfiguration', 'MAT 17:1-13', 'story', 'Life of Jesus', ['Jesus', 'Peter', 'James', 'John', 'Moses', 'Elijah'], ['faith', 'fear'], 'On a mountain, Jesus shines like the sun.'),
  s('help-unbelief', 'Help My Unbelief', 'MRK 9:14-29', 'miracle', 'Life of Jesus', ['Jesus'], ['doubt', 'faith', 'suffering'], 'A father cries, “I believe; help my unbelief!”'),
  s('mary-martha', 'Mary and Martha', 'LUK 10:38-42', 'story', 'Life of Jesus', ['Jesus', 'Mary of Bethany', 'Martha'], ['anxiety'], 'Martha rushes to serve while Mary sits and listens: “You are worried and upset about many things.”'),
  s('adultery', 'Neither Do I Condemn You', 'JHN 8:1-11', 'story', 'Life of Jesus', ['Jesus'], ['guilt', 'forgiveness'], '“Let him who is without sin among you be the first to cast a stone.”'),
  s('man-born-blind', 'The Man Born Blind', 'JHN 9:1-41', 'miracle', 'Life of Jesus', ['Jesus'], ['suffering', 'faith'], '“One thing I do know: I was blind, but now I see!”'),
  s('lazarus', 'Jesus Raises Lazarus', 'JHN 11:1-44', 'miracle', 'Life of Jesus', ['Jesus', 'Lazarus', 'Martha', 'Mary of Bethany'], ['grief', 'hope', 'faith'], 'Jesus weeps at his friend’s tomb, then calls him out.'),
  s('ten-lepers', 'The Ten Lepers', 'LUK 17:11-19', 'miracle', 'Life of Jesus', ['Jesus'], ['gratitude'], 'Ten are healed; one comes back to say thank you.'),
  s('children', 'Let the Children Come', 'MRK 10:13-16', 'story', 'Life of Jesus', ['Jesus'], ['love', 'family'], 'Jesus takes children in his arms and blesses them.'),
  s('rich-ruler', 'The Rich Young Man', 'MRK 10:17-27', 'story', 'Life of Jesus', ['Jesus'], ['temptation', 'purpose'], 'Jesus looks at him and loves him, and the young man goes away sad.'),
  s('bartimaeus', 'Blind Bartimaeus', 'MRK 10:46-52', 'miracle', 'Life of Jesus', ['Jesus', 'Bartimaeus'], ['faith', 'courage'], 'Told to be quiet, a blind beggar shouts all the louder.'),
  s('zacchaeus', 'Zacchaeus', 'LUK 19:1-10', 'story', 'Life of Jesus', ['Jesus', 'Zacchaeus'], ['guilt', 'forgiveness', 'loneliness'], 'A short, hated tax collector climbs a tree, and Jesus invites himself to dinner.'),
  s('triumphal', 'The Triumphal Entry', 'MAT 21:1-11', 'story', 'Life of Jesus', ['Jesus'], ['hope'], 'Palm branches, cloaks on the road, and shouts of “Hosanna!”'),
  s('widows-mite', 'The Widow’s Offering', 'MRK 12:41-44', 'story', 'Life of Jesus', ['Jesus'], ['faith', 'gratitude'], 'Two small coins are worth more than all the rest.'),
  s('bethany-anointing', 'A Beautiful Thing', 'MRK 14:3-9', 'story', 'Life of Jesus', ['Jesus'], ['love', 'gratitude'], 'A woman breaks a jar of perfume over Jesus, and he defends her.'),
  s('feet', 'Jesus Washes the Disciples’ Feet', 'JHN 13:1-17', 'story', 'Life of Jesus', ['Jesus', 'Peter'], ['love', 'purpose'], 'The teacher kneels with a towel and a basin.'),
  s('troubled', 'Let Not Your Heart Be Troubled', 'JHN 14:1-27', 'teaching', 'Life of Jesus', ['Jesus', 'Thomas', 'Philip'], ['anxiety', 'grief', 'fear'], '“Peace I leave with you; my peace I give to you.”'),
  s('gethsemane', 'Gethsemane', 'MAT 26:36-46', 'story', 'Life of Jesus', ['Jesus', 'Peter'], ['sadness', 'anxiety', 'suffering'], '“My soul is consumed with sorrow to the point of death.” Jesus prays in the garden while his friends sleep.'),
  s('denial', 'Peter’s Denial', 'LUK 22:54-62', 'story', 'Life of Jesus', ['Peter', 'Jesus'], ['guilt', 'fear', 'sadness'], 'Three denials, a rooster’s crow, and a look from Jesus.'),
  s('crucifixion', 'The Crucifixion', 'LUK 23:26-49', 'story', 'Life of Jesus', ['Jesus'], ['suffering', 'forgiveness', 'grief'], '“Father, forgive them, for they do not know what they are doing.”'),
  s('resurrection', 'The Empty Tomb', 'JHN 20:1-18', 'miracle', 'Life of Jesus', ['Jesus', 'Mary Magdalene', 'Peter', 'John'], ['grief', 'hope'], 'Weeping in the garden, Mary hears her name.'),
  s('thomas', 'Thomas Believes', 'JHN 20:24-29', 'story', 'Life of Jesus', ['Thomas', 'Jesus'], ['doubt', 'faith'], '“Unless I see…” Jesus shows Thomas his hands.'),
  s('emmaus', 'The Road to Emmaus', 'LUK 24:13-35', 'story', 'Life of Jesus', ['Jesus'], ['sadness', 'doubt', 'hope'], 'Two grieving travelers walk with a stranger whose words set their hearts burning.'),
  s('peter-restored', 'Do You Love Me?', 'JHN 21:1-19', 'story', 'Life of Jesus', ['Peter', 'Jesus'], ['guilt', 'forgiveness', 'purpose'], 'Breakfast on the beach, and three questions for the friend who denied him three times.'),

  // Teachings of Jesus
  s('beatitudes', 'The Beatitudes', 'MAT 5:1-12', 'teaching', 'Teachings of Jesus', ['Jesus'], ['sadness', 'grief', 'hope'], '“Blessed are those who mourn, for they will be comforted.”'),
  s('do-not-worry', 'Do Not Worry', 'MAT 6:25-34', 'teaching', 'Teachings of Jesus', ['Jesus'], ['anxiety', 'provision'], 'Look at the birds of the air; consider the lilies of the field.'),
  s('come-to-me', 'Come to Me, All Who Are Weary', 'MAT 11:28-30', 'teaching', 'Teachings of Jesus', ['Jesus'], ['anxiety', 'strength', 'suffering'], '“I will give you rest.”'),
  s('builders', 'The Wise and Foolish Builders', 'MAT 7:24-27', 'parable', 'Teachings of Jesus', ['Jesus'], ['wisdom', 'strength'], 'One house on the rock, one on the sand, and the same storm.'),
  s('sower', 'The Sower', 'MAT 13:1-23', 'parable', 'Teachings of Jesus', ['Jesus'], ['faith', 'purpose'], 'Seed on the path, on rock, among thorns, and on good soil.'),
  s('weeds', 'The Wheat and the Weeds', 'MAT 13:24-30', 'parable', 'Teachings of Jesus', ['Jesus'], ['waiting'], 'An enemy sows weeds, and the farmer says to wait until the harvest.'),
  s('mustard', 'The Mustard Seed and the Yeast', 'MAT 13:31-33', 'parable', 'Teachings of Jesus', ['Jesus'], ['faith', 'hope'], 'The smallest seed becomes a tree where birds can nest.'),
  s('treasure', 'The Hidden Treasure and the Pearl', 'MAT 13:44-46', 'parable', 'Teachings of Jesus', ['Jesus'], ['purpose'], 'A man sells everything he has for a field with treasure in it.'),
  s('growing-seed', 'The Growing Seed', 'MRK 4:26-29', 'parable', 'Teachings of Jesus', ['Jesus'], ['waiting', 'faith'], 'The seed sprouts and grows, though the farmer does not know how.'),
  s('unforgiving-servant', 'The Unforgiving Servant', 'MAT 18:21-35', 'parable', 'Teachings of Jesus', ['Jesus', 'Peter'], ['forgiveness', 'anger'], 'Forgiven a fortune, a servant throttles a man who owes him a little.'),
  s('vineyard-workers', 'The Workers in the Vineyard', 'MAT 20:1-16', 'parable', 'Teachings of Jesus', ['Jesus'], ['gratitude', 'anger'], 'The last hired are paid the same as the first.'),
  s('two-sons', 'The Two Sons', 'MAT 21:28-32', 'parable', 'Teachings of Jesus', ['Jesus'], ['guilt', 'purpose'], 'One says no and goes; the other says yes and doesn’t.'),
  s('tenants', 'The Wicked Tenants', 'MAT 21:33-46', 'parable', 'Teachings of Jesus', ['Jesus'], ['guilt'], 'Tenants beat the owner’s servants and kill his son.'),
  s('ten-virgins', 'The Ten Bridesmaids', 'MAT 25:1-13', 'parable', 'Teachings of Jesus', ['Jesus'], ['waiting', 'wisdom'], 'Five bring extra oil, and five run out before the bridegroom comes.'),
  s('talents', 'The Talents', 'MAT 25:14-30', 'parable', 'Teachings of Jesus', ['Jesus'], ['purpose', 'fear'], 'Two servants invest what they were given; one buries his out of fear.'),
  s('sheep-goats', 'The Sheep and the Goats', 'MAT 25:31-46', 'parable', 'Teachings of Jesus', ['Jesus'], ['love', 'purpose'], '“Whatever you did for one of the least of these brothers of Mine, you did for Me.”'),
  s('good-samaritan', 'The Good Samaritan', 'LUK 10:25-37', 'parable', 'Teachings of Jesus', ['Jesus'], ['love'], 'Two religious men pass by; a despised outsider stops to help.'),
  s('friend-midnight', 'The Friend at Midnight', 'LUK 11:5-13', 'parable', 'Teachings of Jesus', ['Jesus'], ['faith', 'provision'], '“Ask, and it will be given to you; seek, and you will find.”'),
  s('rich-fool', 'The Rich Fool', 'LUK 12:13-21', 'parable', 'Teachings of Jesus', ['Jesus'], ['anxiety', 'wisdom'], 'A man builds bigger barns, not knowing it is his last night.'),
  s('fig-tree', 'The Barren Fig Tree', 'LUK 13:6-9', 'parable', 'Teachings of Jesus', ['Jesus'], ['hope', 'waiting'], 'A gardener asks for one more year to dig around the tree.'),
  s('great-banquet', 'The Great Banquet', 'LUK 14:15-24', 'parable', 'Teachings of Jesus', ['Jesus'], ['loneliness', 'love'], 'The invited guests make excuses, so the host fills his table with the poor.'),
  s('lost-sheep', 'The Lost Sheep and the Lost Coin', 'LUK 15:1-10', 'parable', 'Teachings of Jesus', ['Jesus'], ['loneliness', 'hope', 'love'], 'A shepherd leaves ninety-nine to find the one.'),
  s('prodigal', 'The Prodigal Son', 'LUK 15:11-32', 'parable', 'Teachings of Jesus', ['Jesus'], ['guilt', 'forgiveness', 'family', 'anger'], 'While he was still a long way off, his father saw him and ran.'),
  s('shrewd-manager', 'The Shrewd Manager', 'LUK 16:1-13', 'parable', 'Teachings of Jesus', ['Jesus'], ['wisdom'], 'A manager about to be fired makes friends with his master’s debtors.'),
  s('rich-man-lazarus', 'The Rich Man and Lazarus', 'LUK 16:19-31', 'parable', 'Teachings of Jesus', ['Jesus'], ['suffering', 'love'], 'A beggar at the gate, and a great chasm afterward.'),
  s('persistent-widow', 'The Persistent Widow', 'LUK 18:1-8', 'parable', 'Teachings of Jesus', ['Jesus'], ['waiting', 'faith', 'strength'], 'A widow keeps coming to an unjust judge until he gives in.'),
  s('pharisee-tax', 'The Pharisee and the Tax Collector', 'LUK 18:9-14', 'parable', 'Teachings of Jesus', ['Jesus'], ['guilt', 'forgiveness'], '“God, have mercy on me, a sinner.”'),
  s('good-shepherd', 'The Good Shepherd', 'JHN 10:1-18', 'teaching', 'Teachings of Jesus', ['Jesus'], ['fear', 'love', 'hope'], '“I am the good shepherd. The good shepherd lays down his life for the sheep.”'),

  // Early church
  s('ascension', 'The Ascension', 'ACT 1:1-11', 'story', 'The Early Church', ['Jesus', 'Peter', 'John'], ['hope', 'purpose'], 'Jesus is taken up, and two men in white ask why they stand looking at the sky.'),
  s('pentecost', 'Pentecost', 'ACT 2:1-41', 'miracle', 'The Early Church', ['Peter'], ['purpose', 'courage'], 'Wind, tongues of fire, and three thousand baptized in a day.'),
  s('lame-man', 'Silver and Gold I Do Not Have', 'ACT 3:1-10', 'miracle', 'The Early Church', ['Peter', 'John'], ['hope', 'gratitude'], 'At the temple gate, a man who never walked goes leaping and praising God.'),
  s('stephen', 'Stephen, the First Martyr', 'ACT 6:8-15; ACT 7:54-60', 'story', 'The Early Church', ['Stephen', 'Paul'], ['courage', 'forgiveness', 'suffering'], 'Facing stones, Stephen sees heaven open and prays for his killers.'),
  s('ethiopian', 'Philip and the Ethiopian', 'ACT 8:26-40', 'story', 'The Early Church', ['Philip'], ['faith', 'purpose'], 'An official reading Isaiah in his chariot asks, “What is there to prevent me from being baptized?”'),
  s('damascus', 'The Road to Damascus', 'ACT 9:1-19', 'story', 'The Early Church', ['Paul', 'Ananias'], ['guilt', 'purpose', 'forgiveness'], 'A persecutor is struck blind by light, and a frightened believer is sent to heal him.'),
  s('cornelius', 'Peter and Cornelius', 'ACT 10:1-48', 'story', 'The Early Church', ['Peter', 'Cornelius'], ['love', 'purpose'], 'A vision of a sheet from heaven opens the door to the Gentiles.'),
  s('peter-prison', 'Peter Escapes from Prison', 'ACT 12:1-17', 'miracle', 'The Early Church', ['Peter', 'Rhoda'], ['faith', 'fear'], 'Chains fall off, and a servant girl is too excited to open the door.'),
  s('paul-silas', 'Singing in Prison', 'ACT 16:16-40', 'miracle', 'The Early Church', ['Paul', 'Silas'], ['suffering', 'strength', 'gratitude'], 'Beaten and chained at midnight, Paul and Silas sing hymns, and the prison shakes.'),
  s('athens', 'Paul in Athens', 'ACT 17:16-34', 'story', 'The Early Church', ['Paul'], ['wisdom', 'purpose'], 'An altar “to an unknown god,” and a sermon at the Areopagus.'),
  s('shipwreck', 'The Shipwreck', 'ACT 27:13-44', 'story', 'The Early Church', ['Paul'], ['fear', 'courage', 'hope'], 'Two weeks in a storm, and Paul tells the sailors to take heart.'),
  s('thorn', 'My Grace Is Sufficient', '2CO 12:7-10', 'teaching', 'The Early Church', ['Paul'], ['suffering', 'strength'], '“When I am weak, then I am strong.”'),
  s('love-chapter', 'Love Is Patient', '1CO 13:1-13', 'teaching', 'The Early Church', ['Paul'], ['love'], 'Without love, nothing else counts.'),
  s('more-than-conquerors', 'Nothing Can Separate Us', 'ROM 8:18-39', 'teaching', 'The Early Church', ['Paul'], ['suffering', 'hope', 'fear'], 'Neither death nor life, nor anything else in creation, can separate us from the love of God.'),

  // Revelation
  s('new-creation', 'All Things New', 'REV 21:1-7', 'story', 'The Promise Ahead', ['John'], ['grief', 'hope', 'suffering'], '“He will wipe away every tear from their eyes.”'),
];
