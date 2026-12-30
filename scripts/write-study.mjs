import { mkdirSync, writeFileSync } from "node:fs";

const out = "/workspace/public/library";
mkdirSync(out, { recursive: true });

const intros = {
  gen: "Genesis names God as creator and Israel as a people called by promise. The book moves from an ordered world to human rebellion, then follows Abraham’s family until famine carries them into Egypt.",
  exo: "Exodus tells how the God of Abraham hears slaves, judges Pharaoh, and binds Israel to himself at Sinai. Rescue and covenant belong together: the people are freed in order to serve.",
  lev: "Leviticus teaches a holy people how to live near a holy God. Sacrifice, priesthood, purity, and the calendar are not side issues. They are the shape of forgiven life.",
  num: "Numbers follows Israel from Sinai to the edge of the land, through census, complaint, and forty years of wandering. The book is about a generation that refused to trust, and another that is prepared to go in.",
  deu: "Deuteronomy is Moses’ preaching on the plains of Moab. He retells the story, re-gives the law, and sets blessing and curse before a people about to cross the Jordan.",
  jos: "Joshua narrates the gift of the land. The Lord fights for Israel, the people are commanded to be faithful, and the inheritance is divided tribe by tribe.",
  jdg: "Judges is a downward spiral. Deliverers rise, the people forget, and the refrain grows louder: everyone did what was right in his own eyes.",
  rut: "Ruth, set in the days of the judges, is a quiet story of loyalty and redemption. A Moabite widow is brought under the wings of Israel’s God and into the line of David.",
  "1sa": "1 Samuel traces the rise of kingship through Samuel, Saul, and David. The Lord looks on the heart, and the throne is a gift that can be forfeited.",
  "2sa": "2 Samuel tells David’s reign: the covenant promise of a lasting house, and the damage done when the king takes what is not his. Grace and judgment both fall on David’s family.",
  "1ki": "1 Kings begins with Solomon’s wisdom and temple, then divides the kingdom. Prophets, especially Elijah, confront kings who trade the Lord for Baal.",
  "2ki": "2 Kings carries both kingdoms to exile. Elisha’s ministry, reforming kings, and finally the fall of Samaria and Jerusalem show that covenant warning was not empty.",
  "1ch": "1 Chronicles retells Israel’s story for a community after exile, with long attention to David’s worship. Genealogy and temple order answer the question of who still belongs to the Lord.",
  "2ch": "2 Chronicles focuses on Judah’s kings and the temple. Seeking the Lord brings rest. Forsaking him brings ruin. The book ends with Cyrus sending the exiles home.",
  ezr: "Ezra recounts the return from Babylon, the rebuilding of the altar and temple, and a later reform of the community’s mixed loyalties. Scripture read aloud becomes the center of renewal.",
  neh: "Nehemiah rebuilds Jerusalem’s walls in the face of scorn, and stands with Ezra as the law is heard. Prayer, work, and repentance belong in the same chapter.",
  est: "Esther never names God, yet the book is full of his hidden care. A Jewish queen and her cousin turn a decreed slaughter into deliverance, remembered at Purim.",
  job: "Job refuses easy answers to innocent suffering. Friends defend a mechanical justice. The Lord answers out of the whirlwind, and Job’s complaint ends in worship, not a theory.",
  psa: "The Psalms are Israel’s prayer book: praise, lament, thanksgiving, and royal hope. They teach the church how to speak to God with the Bible’s own words.",
  pro: "Proverbs trains a person to live wisely under the fear of the Lord. Short sayings and longer poems both aim at a life that fits the grain of God’s world.",
  ecc: "Ecclesiastes tests every pursuit “under the sun” and finds it vapor. The fear of God and the receiving of ordinary gifts are what remain when pretense is stripped away.",
  sng: "The Song of Solomon is love poetry. It celebrates desire within covenant faithfulness, and the church has long heard in it a figure of exclusive love.",
  isa: "Isaiah speaks to Judah across the threat of Assyria and the later shadow of Babylon. Judgment is real, and so is the promise of a servant, a restored Zion, and new heavens.",
  jer: "Jeremiah weeps over a Jerusalem that will not turn. He announces exile, forbids false hope, and yet buys a field because the Lord has promised a return and a new covenant.",
  lam: "Lamentations sits in the ruins of 586 BC. Five poems of grief tell the truth about sin and siege, and in the middle they still say that the Lord’s mercies are new every morning.",
  ezk: "Ezekiel, a priest by the Chebar canal, sees the glory leave the temple and later return. Visions of bones, a shepherd, and a new sanctuary promise life after exile.",
  dan: "Daniel holds together court tales and apocalyptic visions. Faithful exiles outlast emperors, and the son of man receives a kingdom that will not pass away.",
  hos: "Hosea’s broken marriage is a sign of Israel’s unfaithfulness and the Lord’s jealous love. The book ends not with the last word of judgment but with a call to return.",
  jol: "Joel sees a locust plague as the day of the Lord in miniature. He calls for fasting, and he promises a day when the Spirit is poured out on all flesh.",
  amo: "Amos, a herdsman from Judah, indicts Israel’s worship for ignoring the poor. The day of the Lord will be darkness, not a festival, unless justice rolls down.",
  oba: "Obadiah condemns Edom for gloating over Jerusalem’s fall. Pride is brought down, and the kingdom will belong to the Lord.",
  jon: "Jonah is sent to Nineveh and runs the other way. The book is a comedy of mercy: a prophet angry that God relents, and a city spared.",
  mic: "Micah indicts rulers and prophets who sell verdicts, and he promises a ruler from Bethlehem. What the Lord requires is justice, mercy, and a humble walk.",
  nam: "Nahum announces the fall of Nineveh. The Lord is slow to anger and he will not acquit the guilty. Assyria’s violence comes back on her own head.",
  hab: "Habakkuk argues with God about unchecked violence, then is told to wait. The righteous live by faith, and the book ends in a hymn sung from the watchtower.",
  zep: "Zephaniah warns that the day of the Lord will search Jerusalem with lamps. A humble remnant is left, and the Lord rejoices over them with singing.",
  hag: "Haggai prods returned exiles to rebuild the temple. The latter glory will outshine the former, not because the building is grander, but because the Lord is with them.",
  zec: "Zechariah pairs night visions with later oracles of a pierced one and a coming king. Restoration is priestly and royal, and it reaches beyond Judah.",
  mal: "Malachi closes the Twelve with disputes about worship, marriage, and tithes. He points ahead to a messenger and to the great day, and urges the people to remember Moses.",
  mat: "Matthew presents Jesus as Messiah and teacher of Israel, fulfilling the Scriptures. The kingdom is announced, the cross is chosen, and the nations are sent under the risen Lord’s authority.",
  mrk: "Mark moves quickly. Jesus announces the kingdom, frees the bound, and walks toward a cross his disciples do not understand. The centurion’s confession is the book’s destination.",
  luk: "Luke writes an orderly account of all Jesus began to do, with special care for the poor, women, outsiders, and prayer. Salvation is for Israel and, through Israel, for the world.",
  jhn: "John writes so that readers may believe Jesus is the Christ, the Son of God, and have life in his name. Signs and long conversations unfold the glory of the Word made flesh.",
  act: "Acts continues Luke’s story as the risen Jesus pours out the Spirit and the word moves from Jerusalem to Rome. The church is born in preaching, prayer, and trouble.",
  rom: "Romans sets out the gospel Paul preaches: God’s righteousness revealed, Jew and Gentile equally in need, justified by faith, and gathered into one body.",
  "1co": "1 Corinthians answers a gifted but fractured church. The cross reorders wisdom, worship, sex, food, and spiritual gifts, and love outlasts them all.",
  "2co": "2 Corinthians defends a ministry that looks weak. Paul boasts in affliction, appeals for a reconciled church, and organizes a collection as the fruit of grace.",
  gal: "Galatians insists that Gentile believers are not second-class and do not complete Christ by circumcision. Justification is by faith, and the Spirit, not the flesh, produces the family likeness.",
  eph: "Ephesians opens with praise for a plan that unites all things in Christ, then shows Jew and Gentile made one, and a household learning to walk worthy of that calling.",
  php: "Philippians is a letter of joy from custody. Christ is gain, his mindset is the pattern, and the peace of God guards a church Paul loves.",
  col: "Colossians exalts Christ as the one in whom all fullness dwells. The Colossians do not need a supplemental philosophy. They need to continue in the one they received.",
  "1th": "1 Thessalonians encourages a young church under pressure. Paul recalls his visit, answers questions about the dead in Christ, and calls them to sober hope.",
  "2th": "2 Thessalonians steadies believers shaken by a rumor that the day of the Lord has already come. They are to stand firm and to keep working.",
  "1ti": "1 Timothy instructs a pastor in Ephesus about sound teaching, prayer, qualified leaders, and the conduct of the household of God.",
  "2ti": "2 Timothy is Paul’s last letter, urging Timothy to guard the gospel, endure suffering, and preach the word when fashionable or not.",
  tit: "Titus is left in Crete to set the churches in order. Grace trains a people to renounce ungodliness and to live sensibly while they wait.",
  phm: "Philemon is a personal appeal for Onesimus. Paul does not abolish the household by slogan. He reframes it by the gospel: receive him as a brother.",
  heb: "Hebrews exhorts a tired community not to drift from the Son. He is the final priest and sacrifice, and faith is the way to persevere.",
  jas: "James writes to the twelve tribes in the dispersion. Faith that does not work is dead. The tongue, the rich, and the suffering all come under the royal law of love.",
  "1pe": "1 Peter addresses elect exiles. Suffering for doing good is not a detour. It follows the pattern of Christ, and hope is living because of his resurrection.",
  "2pe": "2 Peter warns against false teachers and scoffers. The delay of the promise is patience, and the Scriptures are a lamp until the day dawns.",
  "1jn": "1 John tests the claims of those who have left the community. Fellowship with God shows itself in truth, obedience, and love of the brothers.",
  "2jn": "2 John is a short note to a church addressed as a lady. Walk in truth and love, and do not welcome teachers who deny that Jesus Christ came in the flesh.",
  "3jn": "3 John commends Gaius for supporting traveling workers and rebukes Diotrephes, who loves to be first. Imitate good, not evil.",
  jud: "Jude urges readers to contend for the faith once delivered. Ungodly intruders are marked out by old examples, and the doxology still keeps the church from stumbling.",
  rev: "Revelation unveils the reign of the slaughtered Lamb to churches under pressure. Symbolic visions tell the truth about empire, endurance, and the city that is coming down.",
};

function chapter(n, heading, overview, verses = []) {
  return { n, heading, overview, verses };
}
function v(verse, note) {
  return { v: verse, note };
}

const chapters = {
  gen: [
    chapter(1, "Creation", "Genesis 1 is a temple text as much as a science question. God speaks a habitable world into order, sets humans in it as his image, and rests. The week is the form of the story, and the point is worship: the Maker is unlike the chaos, and the world is good.", [
      v(1, "Creation is not a struggle between gods. One God speaks, and what was not becomes. John 1:1 will start in the same place and name the Word."),
      v(26, "“Image” is royal language. Humans represent God’s rule in the world, male and female together. Dominion is stewardship, not license to ruin."),
      v(31, "The repeated “good” becomes “very good” only when the human pair is in place. Matter is not a mistake to escape."),
    ]),
    chapter(2, "The garden and the marriage", "The second telling slows down. The man is formed from dust and breath, set to work and keep a garden, and given a command that marks the difference between receiving life and seizing it. The woman is built as a matching ally, and marriage is named before any fall."),
    chapter(3, "Rebellion and a promise", "The serpent questions the generosity of God’s command. Desire, then act, then shame, then blame. The judgments are severe and specific, yet a seed of the woman is promised who will crush the serpent. Clothing of skin is the first hint that covering costs a life.", [
      v(15, "This is often called the first gospel. Enmity will run through history until the serpent’s head is crushed. The New Testament reads the victory in Christ’s cross and resurrection."),
    ]),
    chapter(12, "The call of Abram", "Out of the scattered nations, God calls one man. The promises are land, a great nation, and a blessing that will reach all the families of the earth. Abram goes, and the rest of Scripture is the story of this word."),
    chapter(15, "Faith counted as righteousness", "Abram’s heir-anxiety is answered by a night sky and a covenant cut in pieces. He believes the Lord, and it is counted to him as righteousness. Paul will lean his whole argument in Romans and Galatians on this sentence."),
    chapter(22, "The binding of Isaac", "The promised son is asked back. Abraham obeys to the point of the knife, and a ram is provided. The place is named “the Lord will provide.” Hebrews 11 hears a resurrection faith in Abraham’s confidence that they would return."),
  ],
  exo: [
    chapter(3, "The burning bush", "Moses, fugitive and shepherd, is sent back to Egypt by the God of his fathers. The name “I AM” is both presence and freedom: this God is not a local idol and will not be managed."),
    chapter(12, "Passover", "Judgment passes through Egypt, and the only shelter is blood on the door. Israel eats dressed for travel. The meal becomes the memorial of redemption and the pattern the Gospels place behind the last supper."),
    chapter(20, "The ten words", "The law is given to a people already rescued, not as a ladder into God’s favor. It begins “I am the Lord your God, who brought you out.” Worship, time, family, and the neighbor’s life are all held in that rescue."),
  ],
  psa: [
    chapter(1, "Two ways", "The psalter opens with a choice. Delight in the Lord’s instruction makes a person like a rooted tree. The wicked are chaff. The rest of the Psalms will show how hard that path is, and how the blessed man is finally David’s greater son."),
    chapter(22, "Why have you forsaken me?", "A lament of extreme abandonment ends in praise that gathers the nations. The Gospels put the opening line on Jesus’ lips. Read the whole psalm: the one who is poured out is the one who will yet tell God’s name to his brothers.", [
      v(1, "The cry is prayer, not atheism. It quotes a psalm the sufferer still believes God will hear."),
      v(27, "The turn to praise is part of the psalm’s own logic. The afflicted one eats and is satisfied, and the poor are invited to the same table."),
    ]),
    chapter(23, "Shepherd and host", "The most familiar psalm is more than comfort. The Lord leads, restores, sets a table in the presence of enemies, and pursues the singer with goodness. “I shall not want” is trust, not a claim that nothing hard will happen.", [
      v(4, "The valley of deep shadow is walked through, not around. The comfort is presence and the shepherd’s tools, rod and staff."),
    ]),
    chapter(51, "Create in me a clean heart", "David’s prayer after Nathan’s visit does not negotiate. He asks for mercy, truth in the inward parts, and a spirit that will not be taken away. Public worship is not refused, but God will not take a sacrifice that bypasses a broken heart."),
  ],
  isa: [
    chapter(53, "The servant", "The fourth servant song describes one who is despised, pierced for transgressions, and silent before shearers. The punishment that brought peace falls on him, and after death he sees offspring. The apostles preach Jesus from this chapter without apology.", [
      v(5, "Substitution is stated, not hinted. “He was wounded for our transgressions.” The peace and healing are the fruit of that wound."),
      v(11, "The servant’s satisfaction comes after anguish. Many are accounted righteous because he bears their iniquities."),
    ]),
  ],
  mat: [
    chapter(5, "The sermon begins", "Jesus goes up a mountain and teaches the disciples what kingdom life looks like. The beatitudes bless the unlikely. Salt and light assume a public witness. The law is not abolished. It is pressed inward, to anger, desire, speech, and enemies.", [
      v(3, "“Poor in spirit” is not a personality type. It is the confession that the kingdom is gift. The same pattern runs through every beatitude."),
      v(17, "Jesus’ relation to the law is fulfillment, not cancellation. The rest of the sermon shows what fulfillment sounds like in ordinary life."),
    ]),
  ],
  jhn: [
    chapter(1, "The Word became flesh", "John begins before Bethlehem. The Word who was with God and was God becomes flesh and tabernacles among us. John the Baptist is a witness, not the light. The first disciples are found, and they start to rename Jesus with the titles the rest of the book will test.", [
      v(1, "Three clauses, and none of them can be dropped. The Word’s eternity, his distinction from the Father (“with God”), and his deity (“was God”) are all stated before the incarnation is mentioned."),
      v(14, "“Became flesh” is the scandal and the glory. The eternal Word does not pretend to be human. Grace and truth are seen, not only announced."),
      v(18, "The unseen God is made known by the unique Son who is in the Father’s bosom. Revelation is personal before it is informational."),
    ]),
    chapter(2, "Wine and the temple", "The first sign, at Cana, is abundance where a wedding has run out. The temple action shows a different zeal: the Father’s house is not a market, and the true temple is Jesus’ body, which will be raised."),
    chapter(3, "Born from above", "Nicodemus comes at night with a compliment and leaves with a riddle he cannot master. Birth from above is the Spirit’s work. The lifted-up Son is the only way the world, already under judgment for loving darkness, comes into life.", [
      v(3, "“Again” and “from above” are both in the Greek word. Nicodemus hears the wrong one. Jesus is not offering a second try at self-improvement."),
      v(16, "The verse is the gospel in one sentence, and it sits inside a warning. God loves the world by giving the Son. Believing is how that gift is received. Refusing it leaves a person in a condemnation already declared."),
    ]),
    chapter(4, "Worship in spirit and truth", "A Samaritan woman at noon becomes a witness. Jesus crosses ethnic and moral boundaries and talks about living water and a worship that is no longer tied to one mountain. The fields are already white."),
    chapter(5, "The Son and the Father", "A healing on the Sabbath opens a discourse on the Son’s authority to give life and to judge. The Scriptures the leaders search are witnesses to Jesus, and yet they will not come to him for life."),
    chapter(6, "The bread of life", "After the feeding, the crowd wants another meal. Jesus offers himself. Eating his flesh and drinking his blood is faith’s language for receiving the crucified one. Many disciples leave. Peter stays because there is nowhere else to go."),
    chapter(7, "Living water at the feast", "At the Feast of Booths, Jesus stands and cries that the thirsty should come to him. The leaders are divided. The text itself warns the reader about the story of the adulterous woman that later copies insert here."),
    chapter(8, "Before Abraham was, I am", "Light, freedom, and fatherhood are argued in the temple. Slavery is doing sin. True descent from Abraham listens to Jesus. The claim “I am” is heard as blasphemy, and they pick up stones."),
    chapter(9, "The man born blind", "A sign becomes a trial. The man who received sight grows bolder while the seeing leaders become more blind. Jesus finds him after the expulsion and is confessed as Lord."),
    chapter(10, "The good shepherd", "Sheep know the voice that does not flee. Jesus is both the gate and the shepherd who lays down his life and takes it up again. The Father’s hand and the Son’s hand keep the same flock."),
    chapter(11, "Lazarus", "Jesus delays, weeps, and calls a dead man out. The sign is life, and it is also the decision that gets him killed. Resurrection is not a metaphor in this chapter. It is a man walking out of a tomb, and it points to a greater one."),
    chapter(12, "The hour has come", "Mary anoints Jesus for burial. The Greeks ask to see him, and Jesus speaks of a grain of wheat. The hour of glory is the hour of the cross. Isaiah’s hardening word explains the unbelief."),
    chapter(13, "Love to the end", "At supper Jesus washes feet, including the feet of his betrayer, and gives a new commandment. Peter’s denial is predicted. Glory and humiliation share the same table."),
    chapter(14, "The way", "Troubled hearts are answered with the Father’s house, the way that is a person, and the promise of the Spirit. Obedience and love are not opposites. Peace is bequeathed like an inheritance.", [
      v(6, "The exclusiveness of the claim is the kindness of a clear road. Jesus does not point at the way. He is the way, because he alone brings people to the Father."),
    ]),
    chapter(15, "The vine", "Abiding is not a mood. It is remaining in Jesus’ word so that fruit, joy, and love become possible. The world will hate what it hated in him. The Spirit will bear witness, and so will the disciples."),
    chapter(16, "Sorrow turned to joy", "The Spirit convicts the world and guides the disciples into the truth Jesus has already spoken. A little while of grief becomes joy that no one takes away. The chapter ends in peace spoken before the cross, not after it."),
    chapter(17, "The high priestly prayer", "Jesus prays for his glory, for the disciples’ keeping, and for those who will believe through their word. Unity is for witness. The love the Father has for the Son is given to the people the Son is not ashamed to call his own."),
    chapter(18, "Arrest and trial", "Jesus steps forward in the garden and speaks “I am,” and the soldiers fall back. Peter denies. Pilate asks what truth is while Truth stands in front of him. The kingship Jesus claims is not from this world’s way of ruling."),
    chapter(19, "It is finished", "The crucifixion is narrated with Scripture being fulfilled in the details: the clothes, the thirst, the unbroken bones. “It is finished” is a completed work, not a sigh of defeat. Joseph and Nicodemus, secret disciples, bury him richly."),
    chapter(20, "He is risen", "Mary meets the gardener who says her name. The disciples see the Lord and receive the Spirit’s commission to forgive. Thomas’s demand becomes the confession the whole book has been aiming at: my Lord and my God.", [
      v(31, "John states his purpose without coyness. The signs are selected. Belief and life are the intended result, not mere information."),
    ]),
    chapter(21, "Feed my sheep", "A seaside breakfast restores Peter with three questions matching three denials. Love is proved in care of the flock. The beloved disciple’s witness closes the book, and the world could not hold all the other things Jesus did."),
  ],
  rom: [
    chapter(1, "The gospel and the wrath of God", "Paul introduces himself by the gospel of God’s Son, then shows why the world needs it. Humanity suppresses the truth it knows from the created order and trades the glory of God for images. The result is a handed-over life.", [
      v(16, "Paul is not ashamed of the gospel because it is God’s power for salvation, to the Jew first and also to the Greek. Righteousness is revealed in it from faith to faith."),
    ]),
    chapter(2, "The impartial judge", "Jewish privilege is real and is not a shelter from hypocrisy. The doers of the law, not the hearers, are justified in the sense that judgment is according to truth. Circumcision of the heart is what the covenant always wanted."),
    chapter(3, "None righteous, and a righteousness given", "Paul piles Scripture up to say that no one is righteous, Jew or Gentile. Then the turn: the righteousness of God has been manifested apart from law, though the law and the prophets witness to it. It is for all who believe, through the redemption that is in Christ Jesus.", [
      v(24, "Justified freely, by grace, through the redemption in Christ. The price language and the gift language are both required. God is just and the one who justifies."),
    ]),
    chapter(4, "Abraham believed", "Abraham was counted righteous before circumcision. He is the father of all who believe. The God he trusted gives life to the dead and calls things that are not as though they were. That is why the promise rests on grace."),
    chapter(5, "Peace, and the two Adams", "Justified people have peace with God and even boast in suffering, because the love of God has been poured out. Then Paul compares Adam and Christ. One trespass brought condemnation. One act of righteousness brings justification of life.", [
      v(8, "God shows his love not by finding lovely people but by Christ’s death for the ungodly, at the right time."),
    ]),
    chapter(6, "Dead to sin, alive to God", "Grace is not a reason to continue in sin. Union with Christ is a death and a resurrection. Present yourselves to God as people who have been brought from death to life. Sin will not have the throne."),
    chapter(7, "The law and the divided self", "The law is holy, and it exposes sin. Paul describes a miserable dividedness: the desire for good and the captivity to another law. The cry for a deliverer is answered before the chapter ends. Thanks be to God through Jesus Christ our Lord."),
    chapter(8, "No condemnation", "The Spirit chapter. There is no condemnation for those in Christ. The Spirit who raised Jesus dwells in them. Creation groans, the Spirit intercedes, and the called are carried from foreknowledge to glory. Nothing in creation separates them from God’s love in Christ.", [
      v(1, "The verdict comes before the instructions. Walk by the Spirit is chapter 8’s command, but it stands on a condemnation that has already been lifted."),
      v(28, "“All things” includes the groan, not only the pleasant. God works them for good for those who love him and are called according to purpose. The next verses define that good as likeness to the Son."),
      v(31, "The questions are rhetorical and pastoral. If God is for us, the accuser, the hardship, and the future do not get the last word."),
    ]),
    chapter(9, "Israel and the purpose of God", "Paul’s grief for Israel is not pretended. The promise, not mere descent, defines the children. God’s mercy is free. The stumbling over Christ was written about in advance, and it is not the end of the story."),
    chapter(10, "The word is near", "Christ is the end of the law for righteousness to everyone who believes. Confession and faith save. Preaching matters because faith comes by hearing, and hearing by the word of Christ. Israel has heard."),
    chapter(11, "A remnant and a mystery", "God has not rejected his people. A remnant remains, Gentile believers are wild branches grafted in, and they are warned not to boast. The gifts and calling of God are irrevocable. Mercy is the final word over disobedience."),
    chapter(12, "A living sacrifice", "Doctrine becomes a body given over. Do not be conformed to this age. Use gifts without pretending to be the whole body. Bless persecutors. Overcome evil with good."),
    chapter(13, "Authorities, and the approaching day", "Governing authority is God’s servant, not an idol. Pay what is owed, and owe nothing except love, which fulfills the law. The night is far gone. Put on the Lord Jesus Christ."),
    chapter(14, "Weak and strong", "Disputes about food and days must not break fellowship. Each will stand before the Lord. Do not destroy the one for whom Christ died for the sake of your freedom."),
    chapter(15, "Hope from the Scriptures", "The strong bear with the weak, after the pattern of Christ, who became a servant to the circumcised so that the Gentiles might glorify God. Paul explains his priestly ambition to bring the Gentiles as an offering, and his plan to come to Rome on the way to Spain."),
    chapter(16, "Names and a doxology", "A long list of coworkers, many of them women, shows a gospel that makes concrete friendships. Watch out for smooth dividers. The letter ends in praise of the only wise God, who strengthens through the gospel kept secret for long ages."),
  ],
  "1co": [
    chapter(13, "Love", "Between two chapters about spiritual gifts, Paul names the way without which the gifts are noise. Love is patient and does not keep a ledger. Gifts of knowledge and prophecy are for the partial present. Love remains when the perfect comes.", [
      v(4, "The verbs are ordinary and severe. A church fight about status cannot survive this description unless it repents."),
      v(13, "Faith, hope, and love abide. Love is greatest not because the others are small, but because it is the life of God that will still be itself when faith becomes sight."),
    ]),
  ],
  eph: [
    chapter(2, "By grace through faith", "The chapter starts in death and ends in a temple. God makes the dead alive with Christ. Salvation is not from yourselves. Then the horizontal miracle: the dividing wall comes down, and Jew and Gentile are one new people, built together into a dwelling for God.", [
      v(8, "Grace, faith, and gift are stacked so that boasting has nowhere to stand. Faith is the hand that receives. It is not a wage."),
    ]),
  ],
  heb: [
    chapter(11, "By faith", "Faith is the assurance of things hoped for. Abel, Abraham, Moses, and unnamed sufferers all treat God’s promise as more solid than what they can see. None of them received the final city. They wait with us, because God has provided something better."),
  ],
  rev: [
    chapter(21, "The city", "The new heaven and new earth are not an escape from creation but its renewal. The holy city comes down. God dwells with people, and death is gone. The Lamb is the lamp. The invitation of chapter 22 is already implied: the thirsty may drink.", [
      v(3, "The covenant sentence finally has no qualifier. They will be his peoples, and God himself will be with them. Everything the tabernacle and temple pointed toward arrives."),
    ]),
    chapter(22, "Come", "The river and the tree of life close the canon’s long garden story. The words of the prophecy are not to be edited. The Spirit and the bride say come. Amen. Come, Lord Jesus."),
  ],
};

const books = Object.entries(intros).map(([id, intro]) => ({
  id,
  intro,
  chapters: chapters[id] ?? [],
}));

writeFileSync(
  `${out}/commentary.json`,
  JSON.stringify({
    title: "Scriptorium Study Notes",
    license: "Original notes written for Scriptorium. Free to read, copy, and adapt with attribution.",
    books,
  }),
);

console.log("INCOMPLETE_CUT");
