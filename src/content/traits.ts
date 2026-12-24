// Moments when someone in the Bible showed a trait. Each one belongs to a story in stories.ts,
// and `verse` is the moment itself. `npm run check:content` checks that it falls inside that story.

export interface Moment { story: string; who: string; when: string; how: string; verse: string }
export interface Trait { id: string; label: string; moments: Moment[] }

const m = (story: string, who: string, when: string, how: string, verse: string): Moment => ({ story, who, when, how, verse });

export const TRAITS: Trait[] = [
  { id: 'strength', label: 'Strength', moments: [
    m('ziklag', 'David', 'When David’s own men wanted to stone him', 'His town was burned and his family taken. He turned to God for strength, then went after them.', '1SA 30:6'),
    m('raised-hands', 'Moses, Aaron and Hur', 'When Moses’ arms gave out', 'He couldn’t hold them up any longer, so two friends held them up until sunset.', 'EXO 17:12'),
    m('nehemiah', 'Nehemiah and the builders', 'When enemies threatened the wall', 'They split the work: half built while the other half stood guard, from dawn until the stars came out.', 'NEH 4:21'),
    m('samson', 'Samson', 'When Samson had lost everything', 'Blind and in chains, he prayed for strength one last time.', 'JDG 16:28-30'),
    m('thorn', 'Paul', 'When Paul’s trouble didn’t go away', 'He asked three times for it to leave. It stayed, and he learned to lean on God in it.', '2CO 12:8-10'),
    m('gethsemane', 'Jesus', 'When Jesus knew what was coming', 'He told his friends how heavy it was, prayed, and faced it anyway.', 'MAT 26:38-39'),
  ] },
  { id: 'courage', label: 'Courage', moments: [
    m('goliath', 'David', 'When David faced Goliath', 'A whole army was too afraid to fight. A shepherd walked out with a sling.', '1SA 17:45'),
    m('esther', 'Esther', 'When Esther risked her life for her people', 'Going to the king uninvited could mean death. She went.', 'EST 4:16'),
    m('furnace', 'Shadrach, Meshach and Abednego', 'When three friends wouldn’t bow', 'They told the king they wouldn’t worship his statue, even if God didn’t rescue them.', 'DAN 3:17-18'),
    m('lions-den', 'Daniel', 'When praying was against the law', 'Daniel knew the penalty was the lions, and he prayed by his open window as he always had.', 'DAN 6:10'),
    m('deborah', 'Deborah', 'When Barak wouldn’t go without her', 'Deborah went with him to face nine hundred iron chariots.', 'JDG 4:8-9'),
    m('carmel', 'Elijah', 'When Elijah stood alone on the mountain', 'It was one prophet against four hundred and fifty, with the whole nation watching.', '1KI 18:21-22'),
    m('rahab', 'Rahab', 'When Rahab hid the spies', 'She sent the king’s men the wrong way and put her own life on the line.', 'JOS 2:3-4'),
  ] },
  { id: 'faith', label: 'Faith', moments: [
    m('call-abram', 'Abraham', 'When Abram left home without a map', 'God told him to go, and at seventy-five he packed up and went.', 'GEN 12:1-4'),
    m('battle-not-yours', 'Jehoshaphat', 'When Jehoshaphat didn’t know what to do', 'A huge army was on its way. He admitted he had no plan and looked to God.', '2CH 20:12'),
    m('red-sea', 'Moses', 'When Israel was trapped at the sea', 'Water ahead, an army behind, and Moses told them to stand firm.', 'EXO 14:13-14'),
    m('annunciation', 'Mary', 'When Mary said yes', 'The angel’s news would turn her life upside down. She accepted it.', 'LUK 1:38'),
    m('jairus', 'A sick woman', 'When a woman reached for Jesus’ cloak', 'She had been bleeding for twelve years and believed one touch would be enough.', 'MRK 5:27-29'),
    m('canaanite', 'A Canaanite mother', 'When a mother wouldn’t take no for an answer', 'She asked for crumbs, and Jesus praised her great faith.', 'MAT 15:27-28'),
  ] },
  { id: 'perseverance', label: 'Not giving up', moments: [
    m('job-suffers', 'Job', 'When Job lost it all in one day', 'He tore his robe, grieved, and still worshiped.', 'JOB 1:20-21'),
    m('jacob-wrestles', 'Jacob', 'When Jacob wouldn’t let go', 'He wrestled all night, was hurt, and held on for a blessing.', 'GEN 32:24-26'),
    m('hannah', 'Hannah', 'When Hannah kept praying', 'Year after year she had no child. She wept, and she brought it to God again.', '1SA 1:10-11'),
    m('bartimaeus', 'Bartimaeus', 'When the crowd told him to be quiet', 'Bartimaeus shouted louder, and Jesus stopped.', 'MRK 10:47-49'),
    m('paul-silas', 'Paul and Silas', 'When they sang in prison', 'Beaten and locked in stocks, they were singing hymns at midnight.', 'ACT 16:23-25'),
    m('shipwreck', 'Paul', 'When the storm wouldn’t end', 'After days without sun or stars, Paul told everyone on the ship to take courage.', 'ACT 27:20-25'),
  ] },
  { id: 'forgiveness', label: 'Forgiveness', moments: [
    m('meant-for-good', 'Joseph', 'When Joseph could have paid his brothers back', 'They had sold him as a slave. He comforted them and promised to provide for them.', 'GEN 50:19-21'),
    m('brothers-reunite', 'Esau', 'When Esau ran to hug Jacob', 'Jacob had cheated him and expected a fight. He got an embrace.', 'GEN 33:4'),
    m('prodigal', 'A father', 'When a father ran to meet his son', 'The son had wasted everything. His father saw him far off and ran. Jesus told this one as a parable.', 'LUK 15:20'),
    m('crucifixion', 'Jesus', 'When Jesus prayed for the people killing him', 'He asked his Father to forgive them from the cross.', 'LUK 23:33-34'),
    m('stephen', 'Stephen', 'When Stephen was being stoned', 'His last words were a prayer for the people throwing the stones.', 'ACT 7:59-60'),
    m('peter-restored', 'Jesus', 'When Jesus gave Peter another chance', 'Peter had denied him three times. Jesus asked three times if he loved him, and gave him work to do.', 'JHN 21:17'),
  ] },
  { id: 'loyalty', label: 'Loyalty', moments: [
    m('ruth-naomi', 'Ruth', 'When Ruth refused to leave Naomi', 'She could have gone home to her own family. She stayed with her grieving mother-in-law.', 'RUT 1:16-17'),
    m('jonathan', 'Jonathan', 'When Jonathan stood by David', 'His own father wanted David dead. Jonathan warned him and kept him safe.', '1SA 20:16-17'),
    m('roof', 'Four friends', 'When friends tore open a roof', 'They couldn’t get their friend through the crowd, so they lowered him in from above.', 'MRK 2:3-5'),
    m('mephibosheth', 'David', 'When David kept an old promise', 'Jonathan was gone, but David found his son and gave him a place at the king’s table.', '2SA 9:7'),
    m('resurrection', 'Mary Magdalene', 'When Mary stayed at the tomb', 'The others went home. She stayed, crying, and was the first to see Jesus alive.', 'JHN 20:10-11'),
  ] },
  { id: 'kindness', label: 'Kindness', moments: [
    m('good-samaritan', 'A Samaritan', 'When a stranger stopped to help', 'Two others had walked past. He bandaged the man and paid for his care. Jesus told this one as a parable.', 'LUK 10:33-35'),
    m('ruth-boaz', 'Boaz', 'When Boaz looked out for Ruth', 'He told his workers to leave extra grain for her on purpose.', 'RUT 2:15-16'),
    m('rebekah', 'Rebekah', 'When Rebekah watered the camels too', 'A tired traveler asked for a sip. She drew water for all ten of his camels.', 'GEN 24:18-20'),
    m('baby-moses', 'Pharaoh’s daughter', 'When a princess found a crying baby', 'Her father had ordered babies like him killed. She felt sorry for him and saved him.', 'EXO 2:5-6'),
    m('shunammite', 'A woman of Shunem', 'When a woman made room for Elisha', 'She noticed he passed by often, so she had a room built for him.', '2KI 4:9-10'),
    m('children', 'Jesus', 'When Jesus made time for children', 'His disciples tried to send them away. He took them in his arms.', 'MRK 10:14-16'),
  ] },
  { id: 'humility', label: 'Humility', moments: [
    m('feet', 'Jesus', 'When Jesus washed his friends’ feet', 'It was a servant’s job. He took off his outer clothes, tied on a towel and did it.', 'JHN 13:4-5'),
    m('naaman', 'Naaman', 'When a general listened to his servants', 'He was too proud to dip in the Jordan, until they talked him into trying it.', '2KI 5:13-14'),
    m('solomon-wisdom', 'Solomon', 'When a new king admitted he wasn’t ready', 'He could have asked for riches or a long life. He asked for an understanding heart.', '1KI 3:7-9'),
    m('pharisee-tax', 'A tax collector', 'When a man wouldn’t even look up', 'He stood at a distance and simply asked for mercy. Jesus told this one as a parable.', 'LUK 18:13-14'),
    m('nineveh', 'The king of Nineveh', 'When a king got down from his throne', 'He heard Jonah’s warning, put on sackcloth and sat in ashes.', 'JON 3:6'),
  ] },
  { id: 'self-control', label: 'Self-control', moments: [
    m('spares-saul', 'David', 'When David had Saul right in front of him', 'Saul was hunting him. David’s men said to strike, and he wouldn’t.', '1SA 24:4-7'),
    m('joseph-prison', 'Joseph', 'When Joseph walked away', 'His master’s wife pushed him day after day. He refused, and finally ran.', 'GEN 39:9-12'),
    m('temptation', 'Jesus', 'When Jesus was hungry in the wilderness', 'After forty days without food he turned down the easy way out.', 'MAT 4:2-4'),
    m('daniel-food', 'Daniel', 'When Daniel passed up the king’s food', 'He was young, captive and far from home, and he kept to what he believed.', 'DAN 1:8'),
    m('abigail', 'David', 'When David let his anger go', 'He was on his way to take revenge. He listened to Abigail and turned back.', '1SA 25:32-33'),
  ] },
  { id: 'honesty', label: 'Owning up', moments: [
    m('nathan', 'David', 'When David was caught', 'He was king and could have silenced Nathan. He admitted what he had done.', '2SA 12:13'),
    m('zacchaeus', 'Zacchaeus', 'When Zacchaeus paid it back', 'He offered four times what he had taken, plus half of what he owned to the poor.', 'LUK 19:8'),
    m('prodigal', 'A son', 'When a son went home to say sorry', 'He made no excuses to his father. Jesus told this one as a parable.', 'LUK 15:18-21'),
    m('josiah', 'Josiah', 'When Josiah heard the lost book read', 'He realized how far his people had drifted, tore his clothes and set out to fix it.', '2KI 22:11-13'),
    m('samuel-hears', 'Samuel', 'When a boy had to give bad news', 'Samuel was afraid to tell Eli, but he told him everything.', '1SA 3:15-18'),
  ] },
  { id: 'generosity', label: 'Generosity', moments: [
    m('widows-mite', 'A poor widow', 'When a widow gave two small coins', 'Rich people gave more. She gave all she had to live on.', 'MRK 12:42-44'),
    m('ravens', 'The widow of Zarephath', 'When a widow shared her last meal', 'She had a handful of flour left in a famine, and she fed Elijah first.', '1KI 17:12-15'),
    m('five-thousand', 'A boy', 'When a boy’s lunch fed thousands', 'Five loaves and two fish were in one boy’s hands, and they ended up feeding the crowd.', 'JHN 6:9-11'),
    m('bethany-anointing', 'A woman in Bethany', 'When a woman poured out her best', 'People called it a waste. Jesus called it beautiful.', 'MRK 14:3-6'),
    m('lame-man', 'Peter', 'When Peter had no money to give', 'He gave a man who couldn’t walk what he did have.', 'ACT 3:6-7'),
  ] },
  { id: 'wisdom', label: 'Wisdom', moments: [
    m('solomon-wisdom', 'Solomon', 'When two women claimed one baby', 'Solomon found out who the real mother was without a single witness.', '1KI 3:25-27'),
    m('abigail', 'Abigail', 'When Abigail stopped a massacre', 'Her husband had insulted David. She rode out with food and calm words.', '1SA 25:23-25'),
    m('pharaohs-dreams', 'Joseph', 'When Joseph planned for the famine', 'He explained the dream, then laid out how to save a nation from starving.', 'GEN 41:33-36'),
    m('nathan', 'Nathan', 'When Nathan told a king the truth', 'He told David a story about a stolen lamb and let him judge himself.', '2SA 12:5-7'),
    m('boy-jesus', 'Jesus', 'When a twelve-year-old amazed the teachers', 'His parents found him in the temple, listening and asking questions.', 'LUK 2:46-47'),
  ] },
  { id: 'obedience', label: 'Obedience', moments: [
    m('flood', 'Noah', 'When Noah built the ark', 'It was a huge job with no flood in sight, and he did everything God asked.', 'GEN 6:22'),
    m('isaiah-call', 'Isaiah', 'When Isaiah volunteered', 'God asked who would go. Isaiah said yes before he was told what the job was.', 'ISA 6:8'),
    m('fishers', 'Peter', 'When Peter let down the nets again', 'He had caught nothing all night. He tried once more because Jesus said so.', 'LUK 5:4-6'),
    m('damascus', 'Ananias', 'When Ananias went to meet his enemy', 'Saul had come to arrest people like him. Ananias went and called him brother.', 'ACT 9:13-17'),
    m('jericho', 'Joshua', 'When Joshua marched around a city', 'The plan was walking and trumpets. They followed it for seven days.', 'JOS 6:15-16'),
  ] },
  { id: 'gratitude', label: 'Gratitude', moments: [
    m('ten-lepers', 'A Samaritan', 'When one out of ten came back', 'Ten men were healed. One turned around to say thank you.', 'LUK 17:15-18'),
    m('hannah', 'Hannah', 'When Hannah kept her word', 'She got the son she had prayed for and brought him to serve God, as she had promised.', '1SA 1:26-28'),
    m('dancing', 'David', 'When David danced in the street', 'He was so glad that he didn’t care how a king was supposed to look.', '2SA 6:14-15'),
    m('magnificat', 'Mary', 'When Mary burst into song', 'She called herself a humble servant, and she praised God for noticing her.', 'LUK 1:46-49'),
  ] },
];
