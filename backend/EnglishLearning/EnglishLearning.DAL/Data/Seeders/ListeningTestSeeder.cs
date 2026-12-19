using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class ListeningTestSeeder
{
    private const string DefaultImageUrl = "/images/listening/cam19_image.jpg";
    private const string TestLevel = "MEDIUM";
    private const string DefaultAudioType = "audio/mpeg";

    private sealed record OptionSeed(string Key, string Text, bool IsCorrect);

    private sealed record QuestionSeed(
        int Number,
        string Type,
        string Script,
        string QuestionText,
        string CorrectAnswer,
        string Explanation,
        OptionSeed[]? Options = null);

    private sealed record ExerciseSeed(
        int? TopicId,
        string Title,
        string Passage,
        string AudioUrl,
        string Transcript,
        QuestionSeed[] Questions);

    private sealed record TestSeed(
        string Title,
        string ImageUrl,
        ExerciseSeed[] Exercises);

    private static readonly TestSeed[] Tests =
    [
        // =====================================================================
        // Cambridge 19 - Listening Test 1
        // =====================================================================
        new TestSeed(
            "Cambridge 19 - Listening Test 1",
            DefaultImageUrl,
            [
                // -------------------- PART 1 (Q1–Q10) --------------------
                new ExerciseSeed(
                    26,
                    "Hinchingbrooke Country Park",
                    "1",
                    "/audio/cam19-test1-part1.mp3",
                    """
                    SALLY:   Good morning. Hinchingbrooke Country Park, Sally speaking. I’m one of the rangers.

                    JOHN:   Oh hello. My name’s John Chapman, and I’m a teaching assistant at a local primary school. I’ve been asked to arrange a visit to the park for two of our classes.

                    SALLY:   OK. What would you like to know?

                    JOHN:   Well, I’m new to this area, so perhaps you could tell me something about the park first, please.

                    SALLY:   Of course. Altogether the park covers 170 acres, that’s 69 hectares. There are three main types of habitat: wetland, grassland and woodland. The woods are well established and varied, with an oak plantation, and other areas of mixed species. 

                    JOHN:   Right.

                    SALLY:   The wetland is quite varied, too. The original farmland was dug up around 40 years ago to extract gravel. Once this work was completed, the gravel pits filled with water, forming the two large lakes. There are also several smaller ones, ponds and a stream that flows through the park.

                    JOHN:   OK, so I suppose with these different habitats there’s quite a variety of wildlife.

                    SALLY:   There certainly is – a lot of different species of birds and insects, and also animals like deer and rabbits.

                    JOHN:   And I understand you organise educational visits for school parties.

                    SALLY:   That’s right. We can organise a wide range of activities and adapt them to suit all ages.

                    JOHN:   Can you give me some examples of the activities?

                    SALLY:   Well, one focus is on science, where we help children to discover and study plants, trees and insects. They also collect and analyse data about the things they see.

                    JOHN:   Uhuh.

                    SALLY:   Another focus is on geography. The park is a great environment to learn and practice reading a map and using a compass to navigate around the park.

                    JOHN:   Do you do anything connected with history?

                    SALLY:   Yes, we do. For instance, the children can explore how the use of the land has changed over time. Then there’s leisure and tourism.

                    JOHN:   That focuses on your visitors, I would imagine.

                    SALLY:   Yes, mostly. The children find out about them, their requirements, the problems they may cause and how we manage these. And another subject we cover is music: here the children experiment with natural materials to create sounds and explore rhythm and tempo.

                    JOHN:   That must be fun!

                    SALLY:   Most children really enjoy it.

                    ----------------------------------------

                    SALLY:   And of course, all the activities are educational, too. Learning outside the classroom encourages children to be creative, and to explore and discover for themselves.

                    JOHN:   I would imagine they get a sense of freedom that might not be a normal part of their lives. 

                    SALLY:   That’s right. And very often the children discover that they can do things they didn’t know they could do, and they develop new skills. This gives them greater self-confidence.

                    JOHN:   It sounds great. So, what about the practical side of it? How much does it cost for a full-day visit? We would expect to bring between 30 and 40 children.

                    SALLY:   If there are over 30, it costs £4.95 for each child who attends on the day. We invoice you afterwards, so you don’t pay for children who can’t come because of sickness, for example. There’s no charge for leaders and other adults – as many as you want to bring.

                    JOHN:   That sounds very fair. Well, thanks for all the information. I’ll need to discuss it with my colleagues, and I hope to get back to you soon to make a booking.

                    SALLY:   We’ll look forward to hearing from you. Goodbye.

                    JOHN:   Goodbye, and thank you.
                    """,
                    [
                        new QuestionSeed(1, "Note-Completion", "69 hectares",
                            "## Hinchingbrooke Country Park\n## The park\n- Area: [1] hectares", "69",
                            "SALLY:   Of course. Altogether the park covers 170 acres, that’s 69 hectares. There are three main types of habitat: wetland, grassland and woodland. The woods are well established and varied, with an oak plantation, and other areas of mixed species."),
                        new QuestionSeed(2, "Note-Completion", "ponds and a stream",
                            "- Habitats: wetland, grassland and woodland\n- Wetland: lakes, ponds and a [1]\n- Wildlife includes birds, insects and animals", "stream",
                            "SALLY:   The wetland is quite varied, too. The original farmland was dug up around 40 years ago to extract gravel. Once this work was completed, the gravel pits filled with water, forming the two large lakes. There are also several smaller ones, ponds and a stream that flows through the park."),
                        new QuestionSeed(3, "Note-Completion", "analyse data",
                            "## Subjects studied in educational visits include\n- Science: Children look at [1] about plants, etc.", "data",
                            "SALLY:   Well, one focus is on science, where we help children to discover and study plants, trees and insects. They also collect and analyse data about the things they see."),
                        new QuestionSeed(4, "Note-Completion", "reading a map",
                            "- Geography: includes learning to use a [1] and compass", "map",
                            "SALLY:   Another focus is on geography. The park is a great environment to learn and practice reading a map and using a compass to navigate around the park."),
                        new QuestionSeed(5, "Note-Completion", "focuses on your visitors",
                            "- History: changes in land use\n- Leisure and tourism: mostly concentrates on the park's [1]", "visitors",
                            "SALLY:   Then there’s leisure and tourism.\nJOHN:   That focuses on your visitors, I would imagine.\nSALLY:   Yes, mostly. The children find out about them, their requirements, the problems they may cause and how we manage these."),
                        new QuestionSeed(6, "Note-Completion", "create sounds",
                            "- Music: Children make [1] with natural materials, and experiment with rhythm and speed.", "sounds",
                            "SALLY:   And another subject we cover is music: here the children experiment with natural materials to create sounds and explore rhythm and tempo."),
                        new QuestionSeed(7, "Note-Completion", "sense of freedom",
                            "## Benefits of outdoor educational visits\n- They give children a feeling of [1] that they may not have elsewhere.", "freedom",
                            "JOHN:   I would imagine they get a sense of freedom that might not be a normal part of their lives."),
                        new QuestionSeed(8, "Note-Completion", "develop new skills",
                            "- Children learn new [1] and gain self-confidence.", "skills",
                            "SALLY:   That’s right. And very often the children discover that they can do things they didn’t know they could do, and they develop new skills. This gives them greater self-confidence."),
                        new QuestionSeed(9, "Note-Completion", "costs £4.95",
                            "## Practical issues\n- Cost per child: £ [1]", "4.95",
                            "SALLY:   If there are over 30, it costs £4.95 for each child who attends on the day. We invoice you afterwards, so you don’t pay for children who can’t come because of sickness, for example."),
                        new QuestionSeed(10, "Note-Completion", "no charge for leaders",
                            "- Adults, such as [1], free", "leaders",
                            "SALLY:   There’s no charge for leaders and other adults – as many as you want to bring."),
                    ]),

                // -------------------- PART 2 (Q11–Q20) --------------------
                new ExerciseSeed(
                    22,
                    "Stanthorpe Twinning Association",
                    "2",
                    "/audio/cam19-test1-part2.mp3",
                    """
                    It’s great to see so many members of the Twinning Association here tonight. Since the twinning link between our two towns, Stanthorpe here in England and Malatte in France, was established, the relationship between the towns has gone from strength to strength.

                    Last month, 25 members of the association from Stanthorpe spent a weekend in Malatte. Our hosts had arranged a great programme. We learned how cheese is produced in the region and had the chance to taste the products. The theme park trip had to be cancelled, but we all had a great time on the final boat trip down the river – that was the real highlight.

                    This is a special year for the Association because it’s 25 years since we were founded. In Malatte, they’re planning to mark this by building a footbridge in the municipal park. We’ve been discussing what to do here and we’ve decided to plant a poplar tree in the museum gardens. We considered buying a garden seat to put there, but the authorities weren’t happy with that idea.

                    In terms of fundraising to support our activities, we’ve done very well. Our pancake evening was well attended and made record profits. And everyone enjoyed the demonstration of French cookery, which was nearly as successful. Numbers for our film show were limited because of the venue so we’re looking for somewhere bigger next year.

                    We’re looking forward to welcoming our French visitors here next week, and I know that many of you here will be hosting individuals or families. The coach from France will arrive at 5 pm on Friday. Don’t try to do too much that first evening as they’ll be tired, so have dinner in the house or garden rather than eating out. The weather looks as if it’ll be OK so you might like to plan a barbecue. Then the next morning’s market day in town, and that’s always a good place to stroll round.

                    On Saturday evening, we’ll all meet up at the football club, where once again we’ll have Toby Sharp and his band performing English and Scottish country songs. Toby will already be well known to many of you as last year he organized our special quiz night and presented the prizes.

                    --------------------------------------------

                    Now on Sunday, we’ll be taking our visitors to Farley House. You may not all be familiar with it, so here’s a map to help you. You can see the car park at the bottom of the map. There’s an excellent farm shop in the grounds where our visitors can buy local produce – it’s in the old stables, which is the first building you come to. They’re built round a courtyard, and the shop’s in the far corner on the left. There’s also a small café on the right as you go in.

                    I know that one or two of our visitors may not be all that mobile. The main entrance to the house has a lot of steps so you might want to use the disabled entry. This is on the far side of the house from the car park.

                    Children will probably be most interested in the adventure playground. That’s at the northern end of the larger lake, in a bend on the path that leads to the lake. There’s lots for children to do there.

                    There are a number of lovely gardens near the house. The kitchen gardens are rectangular and surrounded by a wall. They’re to the north-east of the house, quite near the smaller lake. They’re still in use and have a great collection of fruit and vegetables.

                    The Temple of the Four Winds is a bit more of a walk – but it’s worth it. Take the path from the car park and go past the western sides of the stables and the house. Then when the path forks, take the right-hand path. Go up there with the woods on your left and the temple is right at the end. There are great views over the whole area.

                    OK, so that’s . . .
                    """,
                    [
                        new QuestionSeed(11, "Multiple-Choice", "final boat trip",
                            "During the visit to Malatte, in France, members especially enjoyed", "B",
                            "Last month, 25 members of the association from Stanthorpe spent a weekend in Malatte. Our hosts had arranged a great programme. We learned how cheese is produced in the region and had the chance to taste the products. The theme park trip had to be cancelled, but we all had a great time on the final boat trip down the river – that was the real highlight.",
                            [
                                new OptionSeed("A", "going to a theme park.", false),
                                new OptionSeed("B", "experiencing a river trip.", true),
                                new OptionSeed("C", "visiting a cheese factory.", false),
                            ]),
                        new QuestionSeed(12, "Multiple-Choice", "plant a poplar tree",
                            "What will happen in Stanthorpe to mark the 25th anniversary of the Twinning Association?", "A",
                            "This is a special year for the Association because it’s 25 years since we were founded. In Malatte, they’re planning to mark this by building a footbridge in the municipal park. We’ve been discussing what to do here and we’ve decided to plant a poplar tree in the museum gardens. We considered buying a garden seat to put there, but the authorities weren’t happy with that idea.",
                            [
                                new OptionSeed("A", "A tree will be planted.", true),
                                new OptionSeed("B", "A garden seat will be bought.", false),
                                new OptionSeed("C", "A footbridge will be built.", false),
                            ]),
                        new QuestionSeed(13, "Multiple-Choice", "pancake evening",
                            "Which event raised most funds this year?", "B",
                            "In terms of fundraising to support our activities, we’ve done very well. Our pancake evening was well attended and made record profits. And everyone enjoyed the demonstration of French cookery, which was nearly as successful. Numbers for our film show were limited because of the venue so we’re looking for somewhere bigger next year.",
                            [
                                new OptionSeed("A", "the film show", false),
                                new OptionSeed("B", "the pancake evening", true),
                                new OptionSeed("C", "the cookery demonstration", false),
                            ]),
                        new QuestionSeed(14, "Multiple-Choice", "have a meal at home",
                            "For the first evening with the French visitors host families are advised to", "C",
                            "We’re looking forward to welcoming our French visitors here next week, and I know that many of you here will be hosting individuals or families. The coach from France will arrive at 5 pm on Friday. Don’t try to do too much that first evening as they’ll be tired, so have dinner in the house or garden rather than eating out. The weather looks as if it’ll be OK so you might like to plan a barbecue.",
                            [
                                new OptionSeed("A", "take them for a walk round the town.", false),
                                new OptionSeed("B", "go to a local restaurant.", false),
                                new OptionSeed("C", "have a meal at home.", true),
                            ]),
                        new QuestionSeed(15, "Multiple-Choice", "listen to a concert",
                            "On Saturday evening there will be the chance to", "A",
                            "On Saturday evening, we’ll all meet up at the football club, where once again we’ll have Toby Sharp and his band performing English and Scottish country songs. Toby will already be well known to many of you as last year he organized our special quiz night and presented the prizes.",
                            [
                                new OptionSeed("A", "listen to a concert.", true),
                                new OptionSeed("B", "watch a match.", false),
                                new OptionSeed("C", "take part in a competition.", false),
                            ]),
                        new QuestionSeed(16, "Multiple-Choice", "in the old stables",
                            "Where is the farm shop at Farley House?", "B",
                            "There’s an excellent farm shop in the grounds where our visitors can buy local produce – it’s in the old stables, which is the first building you come to.",
                            [
                                new OptionSeed("A", "next to the car park", false),
                                new OptionSeed("B", "in the old stables", true),
                                new OptionSeed("C", "inside the main house", false),
                            ]),
                        new QuestionSeed(17, "Multiple-Choice", "use the disabled entry",
                            "Visitors who find it difficult to use steps are advised to", "A",
                            "The main entrance to the house has a lot of steps so you might want to use the disabled entry. This is on the far side of the house from the car park.",
                            [
                                new OptionSeed("A", "use an entrance on the far side of the house.", true),
                                new OptionSeed("B", "ask for help at the main entrance.", false),
                                new OptionSeed("C", "wait for the others in the café.", false),
                            ]),
                        new QuestionSeed(18, "Multiple-Choice", "end of the larger lake",
                            "What does the speaker say about the adventure playground?", "C",
                            "Children will probably be most interested in the adventure playground. That’s at the northern end of the larger lake, in a bend on the path that leads to the lake.",
                            [
                                new OptionSeed("A", "It has only just opened.", false),
                                new OptionSeed("B", "It is in the woods.", false),
                                new OptionSeed("C", "It is close to a lake.", true),
                            ]),
                        new QuestionSeed(19, "Multiple-Choice", "surrounded by a wall",
                            "What does the speaker say about the kitchen gardens?", "B",
                            "The kitchen gardens are rectangular and surrounded by a wall. They’re to the north-east of the house, quite near the smaller lake. They’re still in use and have a great collection of fruit and vegetables.",
                            [
                                new OptionSeed("A", "They are no longer in use.", false),
                                new OptionSeed("B", "They have a wall around them.", true),
                                new OptionSeed("C", "They are a long way from the house.", false),
                            ]),
                        new QuestionSeed(20, "Multiple-Choice", "great views",
                            "According to the speaker, the Temple of the Four Winds is worth visiting because of", "C",
                            "The Temple of the Four Winds is a bit more of a walk – but it’s worth it. There are great views over the whole area.",
                            [
                                new OptionSeed("A", "its unusual history.", false),
                                new OptionSeed("B", "the plants that grow there.", false),
                                new OptionSeed("C", "the views from it.", true),
                            ]),
                    ]),

                // -------------------- PART 3 (Q21–Q30) --------------------
                new ExerciseSeed(
                    20,
                    "Food technology projects",
                    "3",
                    "/audio/cam19-test1-part3.mp3",
                    """
                    COLIN:   I haven’t seen you for a bit, Marie.

                    MARIE:   No. I’ve been busy with my project.

                    COLIN:   You’re making a vegan alternative to eggs, aren’t you? Something that doesn’t use animal products?

                    MARIE:   Yes. I’m using chickpeas. I had two main aims when I first started looking for an alternative to eggs, but actually I’ve found chickpeas have got more advantages.

                    COLIN:   Right.

                    MARIE:   But how about your project on reusing waste food – you were looking at bread, weren’t you?

                    COLIN:   Yes. It’s been hard work, but I’ve enjoyed it. The basic process was quite straightforward – breaking the stale bread down to a paste then reforming it.

                    MARIE:   But you were using 3-D printing, weren’t you, to make the paste into biscuits?

                    COLIN:   Yeah, I’d used that before, but in this project, I had time to play around with different patterns for the biscuits and finding how I could add fruit and vegetables to make them a more appetising colour, and I was really pleased with what I managed to produce.

                    MARIE:   It must’ve been a great feeling to make something appetising out of bits of old bread that would’ve been thrown away otherwise.

                    COLIN:   It was. And I’m hoping that some of the restaurants in town will be interested in the biscuits. I’m going to send them some samples.

                    MARIE:   I came across something on the internet yesterday that might interest you. It was a company that’s developed touch-sensitive sensors for food labels.

                    COLIN:   Mmm?

                    MARIE:   It’s a special sort of label on the food package. When the label’s smooth, the food is fresh and then when you can feel bumps on the label, that means the food’s gone bad. It started off as a project to help visually impaired people know whether food was fit to eat or not.

                    COLIN:   Interesting. So just solid food?

                    MARIE:   No, things like milk and juice as well. But actually, I thought it might be really good for drug storage in hospitals and pharmacies.

                    COLIN:   Right. And coming back to food, maybe it’d be possible to use it for other things besides freshness. Like how many kilograms a joint of meat is. for example.

                    MARIE:   Yes, there’s all sorts of possibilities.

                    ----------------------------------------------

                    COLIN:   I was reading an article about food trends predicting how eating habits might change in the next few years.

                    MARIE:   Oh – things like more focus on local products? That seems so obvious, but the shops are still full of imported foods.

                    COLIN:   Yes, they need to be more proactive to address that.

                    MARIE:   And somehow motivate consumers to change, yes.

                    COLIN:   One thing everyone’s aware of is the need for a reduction in unnecessary packaging – but just about everything you buy in supermarkets is still covered in plastic. The government needs to do something about it.

                    MARIE:   Absolutely. It’s got to change.

                    COLIN:   Do you think there’ll be more interest in gluten – and lactose-free food?

                    MARIE:   For people with allergies or food intolerances? I don’t know. Lots of people I know have been buying that type of food for years now.

                    COLIN:   Yes, even if they haven’t been diagnosed with an allergy.

                    MARIE:   That’s right. One thing I ’ve noticed is the number of branded products related to celebrity chefs – people watch them cooking on TV and then buy things like spice mixes or frozen foods with the chef’s name on . . . I bought something like that once, but I won’t again.

                    COLIN:   Yeah – I bought a ready-made spice mix for chicken which was supposed to be used by a chef I’d seen on television, and it didn’t actually taste of anything.

                    MARIE:   Mm. Did the article mention ‘ghost kitchens’ used to produce takeaway food?

                    COLIN:   No. What are they?

                    MARIE:   Well, they might have the name of a restaurant, but actually they’re a cooking facility just for delivery meals – the public don’t ever go there. But people aren’t aware of that – it’s all kept very quiet.

                    COLIN:   So people don’t realise the food’s not actually from the restaurant?

                    MARIE:   Right.

                    COLIN:   Did you know more and more people are using all sorts of different mushrooms now, to treat different health concerns? Things like heart problems?

                    MARIE:   Hmm. They might be taking a big risk there.

                    COLIN:   Yes, it’s hard to know which varieties are safe to eat. Anyway maybe now…
                    """,
                    [
                        new QuestionSeed(21, "Multiple-Choice", "prevent waste; designs",
                            "Which TWO things did Colin find most satisfying about his bread reuse project? (Choose TWO letters, A–E)", "B,D",
                            "COLIN:   Yeah, I’d used that before, but in this project, I had time to play around with different patterns for the biscuits and finding how I could add fruit and vegetables to make them a more appetising colour, and I was really pleased with what I managed to produce.\nMARIE:   It must’ve been a great feeling to make something appetising out of bits of old bread that would’ve been thrown away otherwise.",
                            [
                                new OptionSeed("A", "receiving support from local restaurants", false),
                                new OptionSeed("B", "finding a good way to prevent waste", true),
                                new OptionSeed("C", "overcoming problems in a basic process", false),
                                new OptionSeed("D", "experimenting with designs and colours", true),
                                new OptionSeed("E", "learning how to apply 3-D printing", false),
                            ]),
                        new QuestionSeed(23, "Multiple-Choice", "drug storage; weight",
                            "Which TWO ways do the students agree that touch-sensitive sensors for food labels could be developed in future? (Choose TWO letters, A–E)", "A,E",
                            "MARIE:   No, things like milk and juice as well. But actually, I thought it might be really good for drug storage in hospitals and pharmacies.\nCOLIN:   Right. And coming back to food, maybe it’d be possible to use it for other things besides freshness. Like how many kilograms a joint of meat is. for example.",
                            [
                                new OptionSeed("A", "for use on medical products", true),
                                new OptionSeed("B", "to show that food is no longer fit to eat", false),
                                new OptionSeed("C", "for use with drinks as well as foods", false),
                                new OptionSeed("D", "to provide applications for blind people", false),
                                new OptionSeed("E", "to indicate the weight of certain foods", true),
                            ]),
                        new QuestionSeed(25, "Multiple-Choice", "full of imported foods",
                            "What does Marie say about the trend towards local products?", "A",
                            "MARIE:   Oh – things like more focus on local products? That seems so obvious, but the shops are still full of imported foods.",
                            [
                                new OptionSeed("A", "Shops still sell a lot of food from abroad.", true),
                                new OptionSeed("B", "Local products cost too much.", false),
                                new OptionSeed("C", "Most consumers already buy local products.", false),
                            ]),
                        new QuestionSeed(26, "Multiple-Choice", "It’s got to change",
                            "What do Colin and Marie agree about food packaging?", "C",
                            "COLIN:   One thing everyone’s aware of is the need for a reduction in unnecessary packaging – but just about everything you buy in supermarkets is still covered in plastic. The government needs to do something about it.\nMARIE:   Absolutely. It’s got to change.",
                            [
                                new OptionSeed("A", "Supermarkets have reduced it successfully.", false),
                                new OptionSeed("B", "Most people are not aware of the problem.", false),
                                new OptionSeed("C", "The present situation needs to change.", true),
                            ]),
                        new QuestionSeed(27, "Multiple-Choice", "for years now",
                            "What does Marie say about gluten-free and lactose-free food?", "B",
                            "MARIE:   For people with allergies or food intolerances? I don’t know. Lots of people I know have been buying that type of food for years now.",
                            [
                                new OptionSeed("A", "Only people with allergies buy it.", false),
                                new OptionSeed("B", "People have been buying it for a long time.", true),
                                new OptionSeed("C", "It is becoming more difficult to find.", false),
                            ]),
                        new QuestionSeed(28, "Multiple-Choice", "didn’t taste of anything",
                            "What was wrong with the spice mix that Colin bought?", "A",
                            "COLIN:   Yeah – I bought a ready-made spice mix for chicken which was supposed to be used by a chef I’d seen on television, and it didn’t actually taste of anything.",
                            [
                                new OptionSeed("A", "It had no flavour.", true),
                                new OptionSeed("B", "It was too expensive.", false),
                                new OptionSeed("C", "It was not made by the chef on the label.", false),
                            ]),
                        new QuestionSeed(29, "Multiple-Choice", "people aren’t aware",
                            "What does Marie say about ‘ghost kitchens’?", "C",
                            "MARIE:   Well, they might have the name of a restaurant, but actually they’re a cooking facility just for delivery meals – the public don’t ever go there. But people aren’t aware of that – it’s all kept very quiet.",
                            [
                                new OptionSeed("A", "They are only open at night.", false),
                                new OptionSeed("B", "They belong to famous chefs.", false),
                                new OptionSeed("C", "The public do not know about them.", true),
                            ]),
                        new QuestionSeed(30, "Multiple-Choice", "taking a big risk",
                            "What worries the students about using mushrooms to treat health problems?", "B",
                            "MARIE:   Hmm. They might be taking a big risk there.\nCOLIN:   Yes, it’s hard to know which varieties are safe to eat.",
                            [
                                new OptionSeed("A", "They are difficult to grow.", false),
                                new OptionSeed("B", "Some of them may not be safe.", true),
                                new OptionSeed("C", "They take a long time to work.", false),
                            ]),
                    ]),

                // -------------------- PART 4 (Q31–Q40) --------------------
                new ExerciseSeed(
                    23,
                    "The Ceide Fields",
                    "4",
                    "/audio/cam19-test1-part4.mp3",
                    """
                    For my presentation today, I’m going to talk about the Céide Fields in the northwest of Ireland, one of the largest Neolithic sites in the world. I recently visited this site and observed the work that is currently being done by a team of archaeologists there.

                    The site was first discovered in the 1930s by a local teacher, Patrick Caulfield. He noticed that when local people were digging in the bog, they were constantly hitting against what seemed to be rows of stones. He realised that these must be walls and that they must be thousands of years old for them to predate the bog which subsequently grew over them.

                    He wrote to the National Museum in Dublin to ask them to investigate, but no one took him seriously. It wasn’t until 40 years later, when Patrick Caulfield’s son Seamus, who had become an archaeologist by then, began to explore further. He inserted iron probes into the bog to map the formation of the stones, a traditional method which local people had always used for finding fuel buried in the bog for thousands of years. Carbon dating later proved that the site was over 5,000 years old and was the largest Neolithic site in Ireland.

                    Thanks to the bog which covers the area, the remains of the settlement at Céide Fields, which is over 5,000 years old, are extremely well-preserved. A bog is 90 percent water; its soil is so saturated that when the grasses and heathers that grow on its surface die, they don’t fully decay but accumulate in layers. Objects remain so well preserved in these conditions because of the acidity of the peat and the deficiency of oxygen. At least 175 days of rain a year are required for this to happen; this part of Ireland gets an average of 225 days.

                    ----------------------------------------------------

                    The Neolithic farmers at Céide would have enjoyed several centuries of relative peace and stability. Neolithic farmers generally lived in larger communities than their predecessors, with a number of houses built around a community building. As they lived in permanent settlements, Neolithic farmers were able to build bigger houses. These weren’t round as people often assume, but rectangular with a small hole in the roof that allowed smoke to escape. This is one of many innovations and indicates that the Neolithic farmers were the first people to cook indoors. Another new technology that Neolithic settlers brought to Ireland was pottery. Fragments of Neolithic pots have been found in Céide and elsewhere in Ireland. The pots were used for many things; as well as for storing food, pots were filled with a small amount of fat and when this was set alight, they served as lamps.

                    It’s thought that the Céide Fields were mainly used as paddocks for animals to graze in. Evidence from the Céide Fields suggests that each plot of land was of a suitable size to sustain an extended family. They may have used a system of rotational grazing in order to prevent over-grazing and to allow for plant recovery and regrowth. This must have been a year-round activity as no structures have been found which would have been used to shelter animals in the winter.

                    However, archaeologists believe that this way of life at Céide ceased abruptly. Why was this? Well, several factors may have contributed to the changing circumstances. The soil would have become less productive and led to the abandonment of farming. The crop rotation system was partly responsible for this as it would have been very intensive and was not sustainable. But there were also climatic pressures too. The farmers at Céide would have enjoyed a relatively dry period, but this began to change and the conditions became wetter as there was a lot more rain. It was these conditions that encouraged the bog to form over the area which survives today.

                    So now I’d like to show you some …
                    """,
                    [
                        new QuestionSeed(31, "Note-Completion-Part-4", "these must be walls",
                            "## Céide Fields\n## Discovery\n- In the 1930s, a local teacher realised that stones beneath the bog surface were once [1].", "walls",
                            "The site was first discovered in the 1930s by a local teacher, Patrick Caulfield. He noticed that when local people were digging in the bog, they were constantly hitting against what seemed to be rows of stones. He realised that these must be walls and that they must be thousands of years old for them to predate the bog which subsequently grew over them."),
                        new QuestionSeed(32, "Note-Completion-Part-4", "Caulfield's son Seamus",
                            "- His [1] became an archaeologist and undertook an investigation of the site:", "son",
                            "It wasn’t until 40 years later, when Patrick Caulfield’s son Seamus, who had become an archaeologist by then, began to explore further."),
                        new QuestionSeed(33, "Note-Completion-Part-4", "finding fuel",
                            "- a traditional method used by local people to dig for [1] was used to identify where stones were located\n- carbon dating later proved the site was Neolithic.", "fuel",
                            "He inserted iron probes into the bog to map the formation of the stones, a traditional method which local people had always used for finding fuel buried in the bog for thousands of years."),
                        new QuestionSeed(34, "Note-Completion-Part-4", "deficiency of oxygen",
                            "- Items are well preserved in the bog because of a lack of [1].", "oxygen",
                            "Objects remain so well preserved in these conditions because of the acidity of the peat and the deficiency of oxygen."),
                        new QuestionSeed(35, "Note-Completion-Part-4", "rectangular",
                            "## Neolithic farmers\n- Houses were [1] in shape and had a hole in the roof.", "rectangular",
                            "As they lived in permanent settlements, Neolithic farmers were able to build bigger houses. These weren’t round as people often assume, but rectangular with a small hole in the roof that allowed smoke to escape."),
                        new QuestionSeed(36, "Note-Completion-Part-4", "served as lamps",
                            "- Neolithic innovations include: cooking indoors; pots used for storage and to make [1].", "lamps",
                            "The pots were used for many things; as well as for storing food, pots were filled with a small amount of fat and when this was set alight, they served as lamps."),
                        new QuestionSeed(37, "Note-Completion-Part-4", "extended family",
                            "- Each field at Céide was large enough to support a big [1].", "family",
                            "Evidence from the Céide Fields suggests that each plot of land was of a suitable size to sustain an extended family."),
                        new QuestionSeed(38, "Note-Completion-Part-4", "shelter in the winter",
                            "- The fields were probably used to restrict the grazing of animals – no evidence of structures to house them during [1].", "winter",
                            "This must have been a year-round activity as no structures have been found which would have been used to shelter animals in the winter."),
                        new QuestionSeed(39, "Note-Completion-Part-4", "soil less productive",
                            "## Reasons for the decline in farming\n- a decline in [1] quality", "soil",
                            "The soil would have become less productive and led to the abandonment of farming."),
                        new QuestionSeed(40, "Note-Completion-Part-4", "a lot more rain",
                            "- an increase in [1]", "rain",
                            "The farmers at Céide would have enjoyed a relatively dry period, but this began to change and the conditions became wetter as there was a lot more rain."),
                    ]),
            ]),

        // =====================================================================
        // Cambridge 19 - Listening Test 2
        // =====================================================================
        new TestSeed(
            "Cambridge 19 - Listening Test 2",
            DefaultImageUrl,
            [
                // -------------------- PART 1 (Q1–Q10) --------------------
                new ExerciseSeed(
                    15,
                    "Guitar Group",
                    "1",
                    "/audio/cam19-test2-part1.mp3",
                    """
                    WOMAN:   Hi Coleman, how are you?

                    COLEMAN:   Good, thanks.

                    WOMAN:   I wanted to have a chat with you because our friend Josh told me that you’ve joined a guitar group and it sounds interesting. I’d really like to learn myself.

                    COLEMAN:   Why don’t you come along? I’m sure there’s room for another person.

                    WOMAN:   Really? So – who runs the classes?

                    COLEMAN:   He’s called a ‘coordinator’ – his name’s Gary Mathieson.

                    WOMAN:   Let me note that down. Gary. . . . How do you spell his surname?

                    COLEMAN:   It’s M-A-T-H-I-E-S-O-N.

                    WOMAN:   Right, thanks.

                    COLEMAN:   He’s retired, actually, but he’s a really nice guy and he used to play in a lot of bands.

                    WOMAN:   Thanks. So how long have you been going?

                    COLEMAN:   About a month now.

                    WOMAN:   And could you play anything before you started?

                    COLEMAN:   I knew a few chords, but that’s all.

                    WOMAN:   I’m sure everyone will be better than me.

                    COLEMAN:   That’s what I thought, too. When I first spoke to Gary on the phone, he said it was a class for beginners, but I was still worried that everyone would be better than me, but we were all equally hopeless!

                    WOMAN:   Oh, that’s reassuring. So where do you meet?

                    COLEMAN:   Well, when I joined the group, they were meeting in Gary’s home, but as the group got bigger, he decided to book a room at the college in town. I prefer going there.

                    WOMAN:   I know that place. I used to go to tap dancing classes there when I was at secondary school. I haven’t been since, though and I can’t remember what road it’s in… is it Lock Street?

                    COLEMAN:   It’s just beyond there at the bottom of New Street near the city roundabout.

                    WOMAN:   Yes, of course.

                    COLEMAN:   The guitar club is on the first floor in Room T347.

                    WOMAN:   Right. And when do you meet? Is it at the weekend?

                    COLEMAN: We meet on Thursdays. It used to be 10.30 and that suited me well, but now we meet at 11. The class that’s in there before us asked if they could have the room for another 30 minutes.

                    WOMAN:   Oh, I see. Well, I’d love to come, but I don’t have a guitar.

                    COLEMAN:   Well, you can always buy a second-hand one. There’s a website called ‘The perfect instrument’ that sells all kinds of guitars, violins and so on. I’m sure you’ll find something there.

                    -------------------------------------- 

                    WOMAN:   So what’s a typical lesson like with Gary?

                    COLEMAN:   Well, he always starts by getting us to tune our guitars. That takes about five minutes.

                    WOMAN:   Uhuh.

                    COLEMAN:   Some people have an app they use, but others do it by ear. Gary goes round and helps them. And while he’s doing that, he tells us what he’s going to do during the lesson.

                    WOMAN:   Right.

                    COLEMAN:   First, we usually spend about ten minutes doing some strumming.

                    WOMAN:   So is that using . . . what are they called . . . plectrums?

                    COLEMAN:   No – we just use our thumbs.

                    WOMAN:   Much easier.

                    COLEMAN:   Gary reminds us where to put our fingers for each chord and then we play them together. Sometimes we all just start laughing because we’re so bad at keeping time, so Gary starts clapping to help us.

                    WOMAN:   Do you learn to play any songs?

                    COLEMAN:   Yes – we do at least one song with words and chords. I mean that’s harder than you think.

                    WOMAN:   Oh, I’m sure it is!

                    COLEMAN:   That part of the lesson takes about 15 minutes. He often brings a recording of the song and plays it to us first. Then he hands out the song and if there’s a new chord in it, we practise that before we play it together – but really slowly.

                    WOMAN:   Do you do any finger picking?

                    COLEMAN:   That’s the last ten minutes of the lesson, when we pick out the individual notes from a tune he’s made up. It’s always quite simple.

                    WOMAN:   That must be hard, though.

                    COLEMAN:   It is, but people like it because they can really concentrate and if we’re all playing well, it sounds quite impressive. The only trouble is that he sometimes gets us to play one at a time – you know, alone.

                    WOMAN:   That’s scary.

                    COLEMAN:   It is, but I’ve got used to it now. At the end he spends about five minutes telling us what to practise for the following week.

                    WOMAN:   Well, thanks Coleman. I’ll go and have a look at that website, I think.
                    """,
                    [
                        new QuestionSeed(1, "Note-Completion", "M-A-T-H-I-E-S-O-N",
                            "## Guitar Group\n- Coordinator: Gary [1]", "Mathieson",
                            "COLEMAN:   He’s called a ‘coordinator’ – his name’s Gary Mathieson.\nWOMAN:   Let me note that down. Gary. . . . How do you spell his surname?\nCOLEMAN:   It’s M-A-T-H-I-E-S-O-N."),
                        new QuestionSeed(2, "Note-Completion", "class for beginners",
                            "- Level: [1]", "beginners",
                            "COLEMAN:   When I first spoke to Gary on the phone, he said it was a class for beginners, but I was still worried that everyone would be better than me, but we were all equally hopeless!"),
                        new QuestionSeed(3, "Note-Completion", "room at the college",
                            "- Place: the [1]", "college",
                            "COLEMAN:   Well, when I joined the group, they were meeting in Gary’s home, but as the group got bigger, he decided to book a room at the college in town. I prefer going there."),
                        new QuestionSeed(4, "Note-Completion", "New Street",
                            "- [1] Street, First floor, Room T347", "New",
                            "COLEMAN:   It’s just beyond there at the bottom of New Street near the city roundabout."),
                        new QuestionSeed(5, "Note-Completion", "meet at 11",
                            "- Time: Thursday morning at [1]", "11/11 am/eleven/eleven am",
                            "COLEMAN: We meet on Thursdays. It used to be 10.30 and that suited me well, but now we meet at 11. The class that’s in there before us asked if they could have the room for another 30 minutes."),
                        new QuestionSeed(6, "Note-Completion", "The perfect instrument",
                            "- Recommended website: 'The perfect [1]'", "instrument",
                            "COLEMAN:   Well, you can always buy a second-hand one. There’s a website called ‘The perfect instrument’ that sells all kinds of guitars, violins and so on. I’m sure you’ll find something there."),
                        new QuestionSeed(7, "Note-Completion", "do it by ear",
                            "## A typical 45-minute guitar lesson\n- 5 minutes | tuning guitars | using an app or by [1]", "ear",
                            "COLEMAN:   Some people have an app they use, but others do it by ear. Gary goes round and helps them."),
                        new QuestionSeed(8, "Note-Completion", "Gary starts clapping",
                            "- 10 minutes | strumming chords using our thumbs | keeping time while the teacher is [1]", "clapping",
                            "COLEMAN:   Sometimes we all just start laughing because we’re so bad at keeping time, so Gary starts clapping to help us."),
                        new QuestionSeed(9, "Note-Completion", "brings a recording",
                            "- 15 minutes | playing songs | often listening to a [1] of a song", "recording",
                            "COLEMAN:   That part of the lesson takes about 15 minutes. He often brings a recording of the song and plays it to us first."),
                        new QuestionSeed(10, "Note-Completion", "play one at a time",
                            "- 10 minutes | playing single notes and simple tunes | playing together, then [1]", "alone",
                            "COLEMAN:   The only trouble is that he sometimes gets us to play one at a time – you know, alone."),
                    ]),

                // -------------------- PART 2 (Q11–Q20) --------------------
                new ExerciseSeed(
                    22,
                    "Lifeboat Volunteer",
                    "2",
                    "/audio/cam19-test2-part2.mp3",
                    """
                    I never really planned to be a lifeboat volunteer when I came to live in Northsea. I’d been working in London as a website designer, but although that was interesting, I didn’t like city life. I’d been really keen on boats as a teenager, and I thought if I went to live by the sea, I might be able to pursue that interest a bit more in my free time. Then I found that the Lifeboat Institution was looking for volunteers, so I decided to apply.

                    The Lifeboat Institution building here in Northsea’s hard to miss; it’s one of the largest in the country. It was built 15 years ago with funds provided by a generous member of the public, who’d lived here all her life. As the Lifeboat Institution is a charity that relies on that kind of donation, rather than funding provided by the government, that kind of help is much needed.

                    When I applied, I had to have a health assessment. The doctors were particularly interested in my vision. I used to be short-sighted, so I’d had to wear glasses, but I’d had laser eye surgery two years earlier so that was OK. They gave me tests for colour blindness and they thought I might have a problem there, but it turned out I was OK.

                    When the coastguard gets an alert, all the volunteers are contacted and rush to the lifeboat station. Our target’s to get there in five minutes, then we try to get the boat off the dock and out to sea in another six to eight minutes. Our team’s proud that we usually achieve that – the average time across the country’s eight and a half minutes.

                    As well as steering the lifeboat, as a ‘helmsman’, I have the ultimate responsibility for the lifeboat. I have to check that the equipment we use is in working order – we have special life jackets that can support up four people in the water. And it’s ultimately my decision whether it’s safe to launch the boat. But it’s very rare not to launch, even in the worst weather.

                    As well as going out on the lifeboat, my work involves other things too. A lot of people underestimate how windy conditions can change at sea, so I speak to youth groups and sailing clubs in the area about the sorts of problems that sailors and swimmers can have if the weather suddenly gets bad. We also have a lot of volunteers who organise activities to raise money for us, and we couldn’t manage without them.

                    --------------------------------------------------------

                    The training we get is a continuous process, focusing on technical competence and safe handling techniques, and it’s given me the confidence to deal with extreme situations without panicking. I was glad I’d done a first aid course before I started, as that’s a big help with the casualty care activities we do. We’ve done a lot on how to deal with ropes and tie knots – that’s an essential skill. After a year, I did a one-week residential course, led by specialists. They had a wave-tank where they could create extreme weather conditions – so we could get experience at what to do if the boat turned over in a storm at night, for example.

                    Since I started, I’ve had to deal with a range of emergency situations.

                    But the work’s hugely motivating. It’s not just about saving lives – I’ve learned a lot about the technology involved. My background in IT’s been useful here, and I can use my expertise to help other volunteers. They’re a great group – we’re like a family really, which helps when you’re dragging yourself out of bed on a cold stormy night. But actually, it’s the colder months that can be the most rewarding time. That’s when the incidents tend to be more serious, and you realise that you can make a huge difference to the outcome.

                    So if any of you listeners are interested…
                    """,
                    [
                        new QuestionSeed(11, "Multiple-Choice", "pursue interest in boats",
                            "What made David leave London and move to Northsea?", "A",
                            "I’d been working in London as a website designer, but although that was interesting, I didn’t like city life. I’d been really keen on boats as a teenager, and I thought if I went to live by the sea, I might be able to pursue that interest a bit more in my free time.",
                            [
                                new OptionSeed("A", "He was eager to develop a hobby.", true),
                                new OptionSeed("B", "He wanted to work shorter hours.", false),
                                new OptionSeed("C", "He found his job in website design unsatisfying.", false),
                            ]),
                        new QuestionSeed(12, "Multiple-Choice", "generous local resident",
                            "The Lifeboat Institution in Northsea was built with money provided by", "B",
                            "It was built 15 years ago with funds provided by a generous member of the public, who’d lived here all her life.",
                            [
                                new OptionSeed("A", "a local organisation.", false),
                                new OptionSeed("B", "a local resident.", true),
                                new OptionSeed("C", "the local council.", false),
                            ]),
                        new QuestionSeed(13, "Multiple-Choice", "tests for colour blindness",
                            "In his health assessment, the doctor was concerned about the fact that David", "A",
                            "They gave me tests for colour blindness and they thought I might have a problem there, but it turned out I was OK.",
                            [
                                new OptionSeed("A", "might be colour blind.", true),
                                new OptionSeed("B", "was rather short-sighted.", false),
                                new OptionSeed("C", "had undergone eye surgery.", false),
                            ]),
                        new QuestionSeed(14, "Multiple-Choice", "six to eight minutes",
                            "After arriving at the lifeboat station, they aim to launch the boat within", "B",
                            "Our target’s to get there in five minutes, then we try to get the boat off the dock and out to sea in another six to eight minutes. Our team’s proud that we usually achieve that – the average time across the country’s eight and a half minutes.",
                            [
                                new OptionSeed("A", "five minutes.", false),
                                new OptionSeed("B", "six to eight minutes.", true),
                                new OptionSeed("C", "eight and a half minutes.", false),
                            ]),
                        new QuestionSeed(15, "Multiple-Choice", "safe to launch the boat",
                            "As a 'helmsman', David has the responsibility of deciding", "C",
                            "And it’s ultimately my decision whether it’s safe to launch the boat. But it’s very rare not to launch, even in the worst weather.",
                            [
                                new OptionSeed("A", "who will be the members of his crew.", false),
                                new OptionSeed("B", "what equipment it will be necessary to take.", false),
                                new OptionSeed("C", "if the lifeboat should be launched.", true),
                            ]),
                        new QuestionSeed(16, "Multiple-Choice", "speak to youth groups",
                            "As well as going out on the lifeboat, David", "A",
                            "A lot of people underestimate how windy conditions can change at sea, so I speak to youth groups and sailing clubs in the area about the sorts of problems that sailors and swimmers can have if the weather suddenly gets bad.",
                            [
                                new OptionSeed("A", "gives talks on safety at sea.", true),
                                new OptionSeed("B", "helps with fundraising.", false),
                                new OptionSeed("C", "recruits new volunteers.", false),
                            ]),
                        new QuestionSeed(17, "Multiple-Choice", "confidence; wave-tank",
                            "Which TWO things does David say about the lifeboat volunteer training? (Choose TWO letters, A–E)", "C,E",
                            "The training we get is a continuous process, focusing on technical competence and safe handling techniques, and it’s given me the confidence to deal with extreme situations without panicking. ... They had a wave-tank where they could create extreme weather conditions – so we could get experience at what to do if the boat turned over in a storm at night, for example.",
                            [
                                new OptionSeed("A", "The residential course developed his leadership skills.", false),
                                new OptionSeed("B", "The training in use of ropes and knots was quite brief.", false),
                                new OptionSeed("C", "The training exercises have built up his mental strength.", true),
                                new OptionSeed("D", "The casualty care activities were particularly challenging for him.", false),
                                new OptionSeed("E", "The wave tank activities provided practice in survival techniques.", true),
                            ]),
                        new QuestionSeed(19, "Multiple-Choice", "winter; like a family",
                            "Which TWO things does David find most motivating about the work he does? (Choose TWO letters, A–E)", "A,B",
                            "They’re a great group – we’re like a family really, which helps when you’re dragging yourself out of bed on a cold stormy night. But actually, it’s the colder months that can be the most rewarding time. That’s when the incidents tend to be more serious, and you realise that you can make a huge difference to the outcome.",
                            [
                                new OptionSeed("A", "experiences when working in winter", true),
                                new OptionSeed("B", "working as part of a team", true),
                                new OptionSeed("C", "being thanked by those he has helped", false),
                                new OptionSeed("D", "the fact that it keeps him fit", false),
                                new OptionSeed("E", "the chance to develop new equipment", false),
                            ]),
                    ]),

                // -------------------- PART 3 (Q21–Q30) --------------------
                new ExerciseSeed(
                    21,
                    "Recycling footwear",
                    "3",
                    "/audio/cam19-test2-part3.mp3",
                    """
                    BELLA:   Hi Don – did you get the copy of the article on recycling footwear that I emailed you?

                    DON:   Yeah – it’s here … I’ve had a look at it.

                    BELLA:   So do you think it’s a good topic for our presentation?

                    DON:   Well, before I started reading it, I thought recycling footwear, well, although it’s quite interesting, perhaps there isn’t enough to say about it, cos we put shoes in recycling bins, they go to charity shops and that’s about it.

                    BELLA:   … but there’s much more to it than that.

                    DON:   I realise that now and I’m keen to research the topic more.

                    BELLA:   That’s great.

                    DON:   One of the things I didn’t realise until I read the article was just how many pairs of trainers get recycled!

                    BELLA:   Well, a lot of young people wear them all the time now. They’ve become more popular than ordinary shoes.

                    DON:   I know. I guess they are very hard-wearing, but don’t they look a bit casual for school uniform? I don’t think they’re right for that.

                    BELLA:   Actually, I think some of them look quite smart on pupils … better than a scruffy old pair of shoes.

                    DON:   So do you keep shoes a long time?

                    BELLA:   Yes. Though I do tend to wear my old pairs for doing dirty jobs like cleaning my bike.

                    BELLA:   I must admit, I’ve recycled some perfectly good shoes, that haven’t gone out of fashion and still fit, just because they don’t look great on me any more. That’s awful isn’t it?

                    DON:   I think it’s common because there’s so much choice. The article did say that recent sales of footwear have increased enormously.

                    BELLA:   That didn’t surprise me.

                    DON:   No. But then it said that the amount of recycled footwear has fallen: it’s 6 percent now compared to a previous level of 11 percent. That doesn’t seem to make sense.

                    BELLA:   That’s because not everything goes through the recycling process. Some footwear just isn’t good enough to re-sell, for one reason or another, and gets rejected.

                    -------------------------------------------

                    BELLA:   So let’s find some examples in the article of footwear that was rejected for recycling.

                    DON:   OK. I think there are some in the interview with the recycling manager. Yeah – here it is.

                    BELLA:   Mmm. Let’s start with the ladies’ high-heeled shoes. What did he say about those?

                    DON:   He said they were probably expensive – the material was suede and they were beige in colour – it looked like someone had only worn them once, but in a very wet field so the heels were too stained with mud and grass to re-sell them.

                    BELLA:   OK … and the leather ankle boots. What was wrong with them?

                    DON:   Apparently, the heels were worn – but that wasn’t the problem. One of the shoes was a much lighter shade than the other one – it had obviously been left in the sun. I suppose even second-hand shoes should look the same!

                    BELLA:   Sure. Then there were the red baby shoes.

                    DON:   Oh yes – we’re told to tie shoes together when we put them in a recycling bin, but people often don’t bother.

                    BELLA:   You’d think it would have been easy to find the other, but it wasn’t. That was a shame because they were obviously new.

                    DON:   The trainers were interesting. He said they looked like they’d been worn by a marathon runner.

                    BELLA:   Yeah – weren’t they split?

                    DON:   Not exactly. One of the soles was so worn under the foot that you could put your finger through it.

                    BELLA:   Well, we could certainly use some of those examples in our presentation to explain why 90 percent of shoes that people take to recycling centres or bins get thrown into landfill.

                    DON:   Mmm. What did you think about the project his team set up to avoid this by making new shoes out of the good parts of old shoes?

                    BELLA:   It sounded like a good idea. They get so many shoes, they should be able to match parts. I wasn’t surprised that it failed, though. I mean who wants to buy second-hand shoes really? Think of all the germs you could catch!

                    DON:   Well, people didn’t refuse them for that reason, did they? It was because the pairs of shoes weren’t identical.

                    BELLA:   They still managed to ship them overseas, though.

                    DON:   That’s another area we need to discuss.

                    BELLA:   You know I used to consider this topic just from my own perspective, by thinking about my own recycling behaviour without looking at the bigger picture. So much happens once shoes leave the recycling area.

                    DON:   It’s not as simple as you first think, and we can show that by taking a very different approach to it.

                    BELLA:   Absolutely. So let’s discuss …
                    """,
                    [
                        new QuestionSeed(21, "Multiple-Choice", "isn't enough to say",
                            "At first, Don thought the topic of recycling footwear might be too", "A",
                            "DON:   Well, before I started reading it, I thought recycling footwear, well, although it’s quite interesting, perhaps there isn’t enough to say about it, cos we put shoes in recycling bins, they go to charity shops and that’s about it.",
                            [
                                new OptionSeed("A", "limited in scope.", true),
                                new OptionSeed("B", "hard to research.", false),
                                new OptionSeed("C", "boring for listeners.", false),
                            ]),
                        new QuestionSeed(22, "Multiple-Choice", "casual for school uniform",
                            "When discussing trainers, Bella and Don disagree about", "B",
                            "DON:   I know. I guess they are very hard-wearing, but don’t they look a bit casual for school uniform? I don’t think they’re right for that.\nBELLA:   Actually, I think some of them look quite smart on pupils … better than a scruffy old pair of shoes.",
                            [
                                new OptionSeed("A", "how popular they are among young people.", false),
                                new OptionSeed("B", "how suitable they are for school.", true),
                                new OptionSeed("C", "how quickly they wear out.", false),
                            ]),
                        new QuestionSeed(23, "Multiple-Choice", "don't look great on me",
                            "Bella says that she sometimes recycles shoes because", "B",
                            "BELLA:   I must admit, I’ve recycled some perfectly good shoes, that haven’t gone out of fashion and still fit, just because they don’t look great on me any more. That’s awful isn’t it?",
                            [
                                new OptionSeed("A", "they no longer fit.", false),
                                new OptionSeed("B", "she no longer likes them.", true),
                                new OptionSeed("C", "they are no longer in fashion.", false),
                            ]),
                        new QuestionSeed(24, "Multiple-Choice", "fallen to 6 percent",
                            "What did the article say that confused Don?", "B",
                            "DON:   No. But then it said that the amount of recycled footwear has fallen: it’s 6 percent now compared to a previous level of 11 percent. That doesn’t seem to make sense.",
                            [
                                new OptionSeed("A", "Public consumption of footwear has risen.", false),
                                new OptionSeed("B", "Less footwear is recycled now than in the past.", true),
                                new OptionSeed("C", "People dispose of more footwear than they used to.", false),
                            ]),
                        new QuestionSeed(25, "Multiple-Choice", "stained with mud and grass",
                            "Why were the ladies’ high-heeled shoes rejected for recycling?", "A",
                            "DON:   It looked like someone had only worn them once, but in a very wet field so the heels were too stained with mud and grass to re-sell them.",
                            [
                                new OptionSeed("A", "The heels were too dirty.", true),
                                new OptionSeed("B", "The colour had faded.", false),
                                new OptionSeed("C", "They were made of cheap material.", false),
                            ]),
                        new QuestionSeed(26, "Multiple-Choice", "a much lighter shade",
                            "What was the problem with the leather ankle boots?", "C",
                            "DON:   Apparently, the heels were worn – but that wasn’t the problem. One of the shoes was a much lighter shade than the other one – it had obviously been left in the sun.",
                            [
                                new OptionSeed("A", "The heels were badly worn.", false),
                                new OptionSeed("B", "They were different sizes.", false),
                                new OptionSeed("C", "One was a different shade from the other.", true),
                            ]),
                        new QuestionSeed(27, "Multiple-Choice", "easy to find the other",
                            "Why could the red baby shoes not be re-sold?", "B",
                            "DON:   Oh yes – we’re told to tie shoes together when we put them in a recycling bin, but people often don’t bother.\nBELLA:   You’d think it would have been easy to find the other, but it wasn’t.",
                            [
                                new OptionSeed("A", "They had been worn too much.", false),
                                new OptionSeed("B", "One of the pair was missing.", true),
                                new OptionSeed("C", "They were tied together too tightly.", false),
                            ]),
                        new QuestionSeed(28, "Multiple-Choice", "one of the soles was worn",
                            "What was wrong with the trainers?", "A",
                            "BELLA:   Yeah – weren’t they split?\nDON:   Not exactly. One of the soles was so worn under the foot that you could put your finger through it.",
                            [
                                new OptionSeed("A", "One of the soles was almost worn through.", true),
                                new OptionSeed("B", "The sides had split.", false),
                                new OptionSeed("C", "They were too old-fashioned.", false),
                            ]),
                        new QuestionSeed(29, "Multiple-Choice", "pairs weren't identical",
                            "Why did the project to make 'new' shoes out of old shoes fail?", "C",
                            "DON:   Well, people didn’t refuse them for that reason, did they? It was because the pairs of shoes weren’t identical.",
                            [
                                new OptionSeed("A", "People believed the 'new' pairs of shoes were unhygienic.", false),
                                new OptionSeed("B", "There were not enough good parts to use in the old shoes.", false),
                                new OptionSeed("C", "The shoes in the 'new' pairs were not completely alike.", true),
                            ]),
                        new QuestionSeed(30, "Multiple-Choice", "very different approach",
                            "Bella and Don agree that they can present their topic", "A",
                            "DON:   It’s not as simple as you first think, and we can show that by taking a very different approach to it.",
                            [
                                new OptionSeed("A", "from a new angle.", true),
                                new OptionSeed("B", "with relevant images.", false),
                                new OptionSeed("C", "in a straightforward way.", false),
                            ]),
                    ]),

                // -------------------- PART 4 (Q31–Q40) --------------------
                new ExerciseSeed(
                    20,
                    "Tardigrades",
                    "4",
                    "/audio/cam19-test2-part4.mp3",
                    """
                    For my project on invertebrates, I chose to study tardigrades. These are microscopic — or to be more precise — near-microscopic animals. There are well over a thousand known species of these tiny animals, which belong to the phylum Tardigrada. Most tardigrades range in length from 0.05 to 1 millimetre, though the largest species can grow to be 1.2 millimetres in length. They are also sometimes called ‘water bears’: ‘water’ because that’s where they thrive best, and ‘bear’ because of the way they move. ‘Moss piglet’ is another name for tardigrades because of the way they look when viewed from the front. They were first discovered in Germany in 1773 by Johann Goeze, who coined the name Tardigrada.

                    As I say, there are many different species of tardigrade — too many to describe here — but, generally speaking, the different species share similar physical traits. They have a body which is short,, and also rounded — a bit like a barrel — and the body comprises four segments. Each segment has a pair of legs, at the end of which are between four and eight sharp claws. I should also say that some species don’t have any claws: what they have are discs,, and these work by means of suction. They enable the tardigrade to cling to surfaces or to grip its prey. Within the body, there are no lungs, or any organs for breathing at all. Instead, oxygen and also blood are transported in a fluid that fills the cavity of the body.

                    As far as the tardigrade’s head is concerned, the best way I can describe this is that it looks rather strange — a bit squashed even — though many of the websites I looked at described its appearance as cute, which isn’t exactly very scientific. The tardigrade’s mouth is a kind of tube that can open outwards to reveal teeth-like structures known as ‘stylets’. These are sharp enough to pierce plant or animal cells.

                    So, where are tardigrades found? Well, they live in every part of the world, in a variety of habitats: most commonly, on the bed of a lake, or on many kinds of plants or in very wet environments. There’s been some interesting research which has found that tardigrades are capable of surviving radiation and very high pressure, and they’re also able to withstand temperatures as low as minus –200 degrees centigrade, or highs of more than 148 degrees centigrade,, which is incredibly hot.

                    -----------------------------------------

                    It has been said that tardigrades could survive long after human beings have been wiped out, even in the event of an asteroid hitting the earth. If conditions become too extreme and tardigrades are at risk of drying out, they enter a state called cryptobiosis. They form a little ball, called a tun — that’s T-U-N — by retracting their head and legs, and their metabolism drops to less than one percent of normal levels. They can stay in this state for decades, and if re-introduced to water, when they will come back to life in a matter of a few hours. While in this state of cryptobiosis, tardigrades produce a protein that protects their DNA. In 2016, scientists revived two tardigrades that had been tuns for more than 30 years. There was a report that,in 1948, a 120-year-old tun was revived, but this experiment has never been repeated. There are currently several tests taking place in space, to determine how long tardigrades might be able to survive there. I believe the record so far is 10 day.

                    So, erm, moving on. In terms of their diet, tardigrades consume liquids in order to survive. Although they have teeth, they don’t use these for chewing. They suck the juices from moss, or extract fluid from seaweed,, but some species prey on other tardigrades, from other species or within their own. I suppose this isn’t surprising, given that tardigrades are mainly comprised of liquid and are coated with a type of gel.

                    Finally, I’d like to mention the conservation status of tardigrades. It is estimated that they have been in existence for approximately half a billion years and, in that time, they have survived five mass extinctions. So, it will probably come as no surprise to you, that tardigrades have not been evaluated by the International Union for Conservation of Nature and are not on any endangered list. Some researchers have described them as thriving.

                    Does anyone have any questions they’d like to ask?
                    """,
                    [
                        new QuestionSeed(31, "Note-Completion-Part-4", "way they move",
                            "## Tardigrades\n- more than 1,000 species, 0.05–1.2 millimetres long\n- also known as water 'bears' (due to how they [1]) and 'moss piglets'", "move",
                            "They are also sometimes called ‘water bears’: ‘water’ because that’s where they thrive best, and ‘bear’ because of the way they move."),
                        new QuestionSeed(32, "Note-Completion-Part-4", "body is short",
                            "## Physical appearance\n- a [1] round body and four pairs of legs", "short",
                            "They have a body which is short, and also rounded — a bit like a barrel — and the body comprises four segments."),
                        new QuestionSeed(33, "Note-Completion-Part-4", "discs/disks",
                            "- claws or [1] for gripping", "discs/disks",
                            "I should also say that some species don’t have any claws: what they have are discs, and these work by means of suction. They enable the tardigrade to cling to surfaces or to grip its prey."),
                        new QuestionSeed(34, "Note-Completion-Part-4", "oxygen and blood",
                            "- absence of respiratory organs\n- body filled with a liquid that carries both [1] and blood", "oxygen",
                            "Within the body, there are no lungs, or any organs for breathing at all. Instead, oxygen and also blood are transported in a fluid that fills the cavity of the body."),
                        new QuestionSeed(35, "Note-Completion-Part-4", "kind of tube",
                            "- mouth shaped like a [1] with teeth called stylets", "tube",
                            "The tardigrade’s mouth is a kind of tube that can open outwards to reveal teeth-like structures known as ‘stylets’."),
                        new QuestionSeed(36, "Note-Completion-Part-4", "withstand temperatures",
                            "## Habitat\n- often found at the bottom of a lake or on plants\n- very resilient and can exist in very low or high [1]", "temperatures",
                            "they’re also able to withstand temperatures as low as minus –200 degrees centigrade, or highs of more than 148 degrees centigrade, which is incredibly hot."),
                        new QuestionSeed(37, "Note-Completion-Part-4", "produce a protein",
                            "## Cryptobiosis\n- In dry conditions, they roll into a ball called a 'tun'.\n- They stay alive with a much lower metabolism than usual.\n- A type of [1] ensures their DNA is not damaged.", "protein",
                            "While in this state of cryptobiosis, tardigrades produce a protein that protects their DNA."),
                        new QuestionSeed(38, "Note-Completion-Part-4", "survive in space",
                            "- Research is underway to find out how many days they can stay alive in [1].", "space",
                            "There are currently several tests taking place in space, to determine how long tardigrades might be able to survive there. I believe the record so far is 10 day."),
                        new QuestionSeed(39, "Note-Completion-Part-4", "fluid from seaweed",
                            "## Feeding\n- consume liquids, e.g., those found in moss or [1]\n- may eat other tardigrades", "seaweed",
                            "They suck the juices from moss, or extract fluid from seaweed, but some species prey on other tardigrades, from other species or within their own."),
                        new QuestionSeed(40, "Note-Completion-Part-4", "not on endangered list",
                            "## Conservation status\n- They are not considered to be [1].", "endangered",
                            "So, it will probably come as no surprise to you, that tardigrades have not been evaluated by the International Union for Conservation of Nature and are not on any endangered list."),
                    ]),
            ]),

        // =====================================================================
        // Cambridge 19 - Listening Test 3
        // =====================================================================
        new TestSeed(
            "Cambridge 19 - Listening Test 3",
            DefaultImageUrl,
            [
                // -------------------- PART 1 (Q1–Q10) --------------------
                new ExerciseSeed(
                    17,
                    "Local food shops",
                    "1",
                    "/audio/cam19-test3-part1.mp3",
                    """
                    LEON:   Hi Shannon – how are you settling into your new flat?

                    SHANNON:   Really well, thanks.

                    LEON:   You look like you’re going shopping.

                    SHANNON:   Yes, I am. My cousins are coming to stay for a couple of days, and I have to cook for them.

                    LEON:   Well, there are plenty of places to buy food in Kite Place – it’s the area by the harbour.

                    SHANNON:   Oh. OK, I’ll find that on the map. Thanks.

                    LEON:   What sort of food do you need to get?

                    SHANNON:   Well, neither of them eats meat but they both like fish.

                    LEON:   Well, there’s a really good fish market there.

                    SHANNON:   Oh great – where is it exactly?

                    LEON:   It’s at the far end of Kite Place, so you have to go over the bridge and then it’s on the right.

                    SHANNON:   OK – is it open all day?

                    LEON:   It doesn’t close until four, but I’d recommend going earlier than that – it does run out of some things.

                    SHANNON:   Oh, I don’t want that to happen.

                    LEON:   As long as you get there by 3.30. you should be fine. It’s only 11 now, so plenty of time.

                    SHANNON:   Right.

                    LEON:   Do you need to buy vegetables too?

                    SHANNON:   I do, and I want to avoid all the plastic packaging in the supermarket!

                    LEON:   Well, there’s a really nice organic shop there. Now what’s it called … it’s the name of a flower. I know, it’s ‘Rose’.

                    SHANNON:   That’s a nice name.

                    LEON:   Yeah – it sells vegetables and quite a lot of other stuff.

                    SHANNON:   And where’s that?

                    LEON:   Well, as you reach the market, you’ll see a big grey building on your left – I think it used to be a warehouse. Anyway, now it’s a restaurant upstairs, but the ground floor has two shops either side of the entrance and it’s the one on the left.

                    SHANNON:   That’s easy enough.

                    LEON:   You can’t miss it – there’s also a big sign on the pavement so you can look for that.

                    SHANNON:   Fine! I guess if I need anything else, I’ll have to go to the supermarket.

                    LEON:   Yeah – you should be able to get everything you need, but there’s a minibus that goes to the supermarket if you need it. It’s purple and the number is 289.

                    SHANNON:   Thanks, that’s great.

                    -------------------------------------------------

                    LEON:   So what do you need to get at the fish market? The salmon is always very good and the shellfish.

                    SHANNON:   I’m going to make a curry, I think, and I need about 12 prawns for that.

                    LEON:   They’ll have plenty of those.

                    SHANNON:   OK.

                    LEON:   Have you ever tried samphire?

                    SHANNON:   No – what’s that?

                    LEON:   It’s a type of seaweed. I just ask for a handful and you fry it in butter. It’s delicious!

                    SHANNON:   Oh, I might try that- how do you spell it?

                    LEON:   It’s S-A-M-P-H-l-R-E.

                    SHANNON:   Great – it’s always good to try something different.

                    LEON:   Yeah.

                    SHANNON:   I’ll see what beans they have in the organic shop and I think I’ll get something for dessert there.

                    LEON:   How about a mango?

                    SHANNON:   I’m not sure – they’re not always ripe. I’d prefer a melon – it’s bigger too.

                    LEON:   Good idea. The owner also sells a lot of spices there that you can put in a curry, and things like coconut.

                    SHANNON:   Oh, that’s very helpful. I’ll have a look.

                    LEON:   No problem.

                    SHANNON:   I know bread doesn’t really go with curry but I always like to have some in case.

                    LEON:   As I said – all the bread is home-made and there’s lots of variety. I like the brown bread myself.

                    SHANNON:   Mm, sounds good.

                    LEON: They sell other things there too.

                    SHANNON: Like cakes? I love chocolate cake.

                    LEON: Well – not that, but they have a whole range of tarts and the best are the strawberry ones.

                    SHANNON: Perfect – hopefully I won t even have to go to the supermarket!
                    """,
                    [
                        new QuestionSeed(1, "Note-Completion", "area by the harbour",
                            "## Local food shops\n## Where to go\n- Kite Place – near the [1]", "harbour/harbor",
                            "LEON:   Well, there are plenty of places to buy food in Kite Place – it’s the area by the harbour."),
                        new QuestionSeed(2, "Note-Completion", "cross the bridge",
                            "## Fish market\n- cross the [1] and turn right", "bridge",
                            "LEON:   It’s at the far end of Kite Place, so you have to go over the bridge and then it’s on the right."),
                        new QuestionSeed(3, "Note-Completion", "before 3.30 pm",
                            "- best to go before [1] pm, earlier than closing time", "3.30/3:30/half past three",
                            "LEON:   As long as you get there by 3.30. you should be fine. It’s only 11 now, so plenty of time."),
                        new QuestionSeed(4, "Note-Completion", "called 'Rose'",
                            "## Organic shop\n- called '[1]'\n- below a restaurant in the large, grey building", "Rose",
                            "LEON:   Well, there’s a really nice organic shop there. Now what’s it called … it’s the name of a flower. I know, it’s ‘Rose’."),
                        new QuestionSeed(5, "Note-Completion", "big sign outside",
                            "- look for the large [1] outside", "sign",
                            "LEON:   You can’t miss it – there’s also a big sign on the pavement so you can look for that."),
                        new QuestionSeed(6, "Note-Completion", "purple minibus",
                            "## Supermarket\n- take a [1] minibus, number 289", "purple",
                            "LEON:   Yeah – you should be able to get everything you need, but there’s a minibus that goes to the supermarket if you need it. It’s purple and the number is 289."),
                        new QuestionSeed(7, "Note-Completion", "samphire seaweed",
                            "## Shopping – Fish market\n- To buy: a dozen prawns\n- Other ideas: a handful of [1] (type of seaweed)", "samphire",
                            "LEON:   Have you ever tried samphire?\nSHANNON:   No – what’s that?\nLEON:   It’s a type of seaweed. ... It’s S-A-M-P-H-I-R-E."),
                        new QuestionSeed(8, "Note-Completion", "melon for dessert",
                            "## Shopping – Organic shop\n- To buy: beans and a [1] for dessert", "melon",
                            "SHANNON:   I’m not sure – they’re not always ripe. I’d prefer a melon – it’s bigger too."),
                        new QuestionSeed(9, "Note-Completion", "spices and coconut",
                            "- Other ideas: spices and [1]", "coconut",
                            "LEON:   Good idea. The owner also sells a lot of spices there that you can put in a curry, and things like coconut."),
                        new QuestionSeed(10, "Note-Completion", "strawberry tart",
                            "## Shopping – Bakery\n- To buy: a brown loaf\n- Other ideas: a [1] tart", "strawberry",
                            "LEON: Well – not that, but they have a whole range of tarts and the best are the strawberry ones."),
                    ]),

                // -------------------- PART 2 (Q11–Q20) --------------------
                new ExerciseSeed(
                    30,
                    "Children's book festival",
                    "2",
                    "/audio/cam19-test3-part2.mp3",
                    """
                    PRESENTER:   The children’s book festival is coming up again soon and here to tell us all about it is the festival’s organiser, Jenny Morgan. So tell us what we can expect this year, Jenny.

                    JENNY:   Well, as usual we’ve got five days of action-packed exciting events for children, with writers coming from all over the country getting involved.

                    Just to give you an idea of what’s on offer in the workshops, first of all, there’s a very special event called Superheroes. This is a chance for deaf children to share their reading experiences with author Madeleine Gordon, who is herself hearing impaired.

                    ‘Just do it’ is a practical workshop led by the well-known illustrator Mark Keane. He’ll take participants on a magical journey to faraway lands with an opportunity for aspiring actors to do some role play.

                    ‘Count on me’ is an inspiring and entertaining look at the issues of friendship for 13–14-year-olds. It looks at some of the friendships described in popular books and asks participants to compare these with their own experiences.

                    ‘Speak up’ is part of a series of workshops on the subject of mental health. This is a creative writing workshop encouraging children to describe situations where young people experience loneliness. A recent survey revealed that children can be lonely even when they’re at home with their families.

                    ‘Jump for joy’, as many of you will know, is the heart-warming, best-selling story by Nina Karan about a young girl’s trip to visit her relatives in India. It recently received the gold medal at the Waterford Awards. Nina will get children to celebrate the word ‘joy’ by writing a poem.

                    ‘Sticks and stones’ is the beautifully illustrated picture book for young readers about a community who organise an African-Caribbean festival to help local children learn about their Jamaican roots. This will be a musical event where children will have the chance to play steel drums. This is bound to be very popular, so please book as soon as possible.

                    --------------------------------------

                    PRESENTER:   Thanks Jenny. That all sounds really interesting. I’m just wondering if you have a favourite book you could recommend for our readers?

                    JENNY:   It’s hard to choose, but Alive and Kicking is definitely worth mentioning. You won’t have heard of the writer as it’s her first book – which is really impressive. It’s basically the teenage diary of a boy from Somalia who comes to live in the UK. It deals with the serious issue of immigration and all the challenges the boy has to face at school and with the language barrier, etc. Usually, books like this are quite sad, but this one actually made me cry with laughter. On each page, there are simple but hilarious black and white stick drawings of the boy with his friends and teachers. At the end of each diary entry, there are new English words the boy learns each day, which may help develop some children’s vocabulary.

                    PRESENTER:   I think my kids would enjoy that. What about any advice for parents on how to encourage their children to read more?

                    JENNY:   Well, this is something I get asked about a lot. There are so many distractions for kids these days that it can be hard to find time for reading. One thing I’d say is to make time to sit down with your child and share books with them. A lot of parents give up reading aloud to their children as soon as they learn to read independently, but this is a mistake. It’s good to read more advanced books to them as it helps to develop their vocabulary. If you don’t have time for this, then let them listen to audio books. Often, they’ll want to read books they’ve listened to for themselves. I think it’s a good idea to make a mental note of the type of books your child is reading – often they just read the same genre all the time, which can get a bit boring. You can introduce new authors and genres to them. Librarians should be able to help you with this.

                    PRESENTER:   Well Jenny, I think that’s really useful… .
                    """,
                    [
                        new QuestionSeed(11, "Multiple-Choice", "a chance for deaf children",
                            "The ‘Superheroes’ event is intended for children who", "B",
                            "JENNY:   This is a chance for deaf children to share their reading experiences with author Madeleine Gordon, who is herself hearing impaired.",
                            [
                                new OptionSeed("A", "would like to become authors.", false),
                                new OptionSeed("B", "are deaf.", true),
                                new OptionSeed("C", "do not enjoy reading.", false),
                            ]),
                        new QuestionSeed(12, "Multiple-Choice", "do some role play",
                            "In the ‘Just do it’ workshop, children will be able to", "C",
                            "JENNY:   He’ll take participants on a magical journey to faraway lands with an opportunity for aspiring actors to do some role play.",
                            [
                                new OptionSeed("A", "learn how to illustrate a book.", false),
                                new OptionSeed("B", "talk about journeys they have made.", false),
                                new OptionSeed("C", "take part in role play.", true),
                            ]),
                        new QuestionSeed(13, "Multiple-Choice", "compare with own experiences",
                            "In ‘Count on me’, teenagers will be asked to", "A",
                            "JENNY:   It looks at some of the friendships described in popular books and asks participants to compare these with their own experiences.",
                            [
                                new OptionSeed("A", "compare friendships in books with their own.", true),
                                new OptionSeed("B", "write a story about a friend.", false),
                                new OptionSeed("C", "recommend a book to a friend.", false),
                            ]),
                        new QuestionSeed(14, "Multiple-Choice", "experience loneliness",
                            "What will children write about in the ‘Speak up’ workshop?", "B",
                            "JENNY:   This is a creative writing workshop encouraging children to describe situations where young people experience loneliness.",
                            [
                                new OptionSeed("A", "family holidays", false),
                                new OptionSeed("B", "feeling lonely", true),
                                new OptionSeed("C", "learning to speak in public", false),
                            ]),
                        new QuestionSeed(15, "Multiple-Choice", "writing a poem",
                            "What will children do in the ‘Jump for joy’ event?", "A",
                            "JENNY:   Nina will get children to celebrate the word ‘joy’ by writing a poem.",
                            [
                                new OptionSeed("A", "write a poem", true),
                                new OptionSeed("B", "learn a traditional dance", false),
                                new OptionSeed("C", "design a medal", false),
                            ]),
                        new QuestionSeed(16, "Multiple-Choice", "bound to be very popular",
                            "Why should people book early for the ‘Sticks and stones’ event?", "C",
                            "JENNY:   This will be a musical event where children will have the chance to play steel drums. This is bound to be very popular, so please book as soon as possible.",
                            [
                                new OptionSeed("A", "There are only a few steel drums.", false),
                                new OptionSeed("B", "It will take place in a small room.", false),
                                new OptionSeed("C", "A lot of people will want to attend.", true),
                            ]),
                        new QuestionSeed(17, "Multiple-Choice", "funny; important topic",
                            "Which TWO reasons does the speaker give for recommending Alive and Kicking? (Choose TWO letters, A–E)", "D,E",
                            "JENNY:   It deals with the serious issue of immigration and all the challenges the boy has to face at school and with the language barrier, etc. Usually, books like this are quite sad, but this one actually made me cry with laughter.",
                            [
                                new OptionSeed("A", "It will appeal to both boys and girls.", false),
                                new OptionSeed("B", "The author is well known.", false),
                                new OptionSeed("C", "It has colourful illustrations.", false),
                                new OptionSeed("D", "It is funny.", true),
                                new OptionSeed("E", "It deals with an important topic.", true),
                            ]),
                        new QuestionSeed(19, "Multiple-Choice", "audio books; librarians",
                            "Which TWO pieces of advice does the speaker give to parents about reading? (Choose TWO letters, A–E)", "B,C",
                            "JENNY:   If you don’t have time for this, then let them listen to audio books. Often, they’ll want to read books they’ve listened to for themselves. ... You can introduce new authors and genres to them. Librarians should be able to help you with this.",
                            [
                                new OptionSeed("A", "Encourage children to write down new vocabulary.", false),
                                new OptionSeed("B", "Allow children to listen to audio books.", true),
                                new OptionSeed("C", "Get recommendations from librarians.", true),
                                new OptionSeed("D", "Give children a choice about what they read.", false),
                                new OptionSeed("E", "Only read aloud to children until they can read independently.", false),
                            ]),
                    ]),

                // -------------------- PART 3 (Q21–Q30) --------------------
                new ExerciseSeed(
                    26,
                    "Science experiment with mice",
                    "3",
                    "/audio/cam19-test3-part3.mp3",
                    """
                    CLARE:   Hi Jake. How are you getting on with the practical teaching?

                    JAKE:   It’s harder than I expected, but I’ve got some great classes. How about you?

                    CLARE:   Not brilliant. I’m really struggling with my Year 12 science class.

                    JAKE:   Are they hard to control?

                    CLARE:   Well, I don’t have discipline problems as such. It’s just that they don’t seem to think that science has anything to do with their lives. It’s depressing. They listen to what I say, and I gave them a test last week and the results weren’t too bad, but there’s no real engagement.

                    JAKE:   Right.

                    CLARE:   And as part of my teaching practice, I have to design an experiment for them to do. I was wondering about something on the children’s diets… you know, asking them to record what they eat and maybe linking it to their state of health.

                    JAKE:   Mmm. Let’s think. So your methodology would involve the children recording what they eat. OK, but you’d also need to have access to the children’s medical records and I don’t think people would be happy about that; confidentiality would be an issue. If you could get the right data, the conclusions might be significant, but I suspect it’s just not going to be easy.

                    CLARE:   Right.

                    JAKE:   Have you thought about doing an experiment using animals?

                    CLARE:   Wouldn’t that be upsetting for the children?

                    JAKE:   Well, the animals don’t have to be harmed in any way. It could just be an experiment where they’re given a certain diet and the effects are observed.

                    CLARE:   Would I have to get permission to use animals?

                    JAKE:   Yes, you’d have to submit an outline of the experiment and fill in a form, but it’s quite straightforward.

                    CLARE:   But if we found out that, say, a particular diet affects the health of animals, the same thing wouldn’t necessarily be true for people, would it?

                    JAKE:   No that’s true, but the findings for any experiment are going to be limited. It’s inevitable.

                    CLARE:   I suppose so. So what animals could I use to investigate the effects of diet? Mice?

                    JAKE:   Yes. You’d need experimental mice – ones that have been specially bred for experiments. OK, so what will your experiment be investigating exactly?

                    CLARE:   Well, something to do with nutrition. So maybe we could look at food supplements… things like extra iron and extra protein, and their impact on health.

                    JAKE:   Mmm. That might be rather broad. Maybe just look at the effects of one supplement, like sugar, on the health of the mice?

                    CLARE:   In fact, maybe the focus could be on whether mice can control their own diet.

                    JAKE:   So, what happens when they have access to more sugar, that they don’t really need?

                    CLARE:   Exactly. Do they eat it or do they decide to leave it?

                    JAKE:   Great. Then later on, you could do a follow-up experiment adding another variable. Like, you could give some of the mice the chance to be more active, running on a wheel or something, and the others just sit around and don’t do much.

                    CLARE:   Or I could repeat the experiment but change the type of food I provided . . . or use mice with a different genetic structure. But I think your idea would be more interesting, I might think about that some more.

                    ---------------------------------------------

                    CLARE:   So can I talk through a possible procedure for the experiment where mice are given a sugar supplement?

                    JAKE:   Sure. I did a similar experiment in college actually.

                    CLARE:   Great. So how many mice would I need?

                    JAKE:   I’d say about 12. And all young ones, not a mixture of old and young.

                    CLARE:   OK. And I’d need two groups of equal sizes, so six in each group. And how would I tell them apart? I suppose I could put some sort of tag on one group… or just mark them in some way?

                    JAKE:   You could use food colouring, that wouldn’t hurt them.

                    CLARE:   Perfect. Then each group would go into a separate cage, and one group, let’s call them group A, would be the control group. So they’d just have ordinary mouse food. I suppose you can buy that?

                    JAKE:   Yes, it comes in dry pellets.

                    CLARE:   And the other group would have the same as the first group, but they’d also have the extra sugar.

                    JAKE:   Would you just give them straight sugar?

                    CLARE:   I might be better to give them something like cereal with it.

                    JAKE:   Hmm. Then you’d need to weigh the mice, I should think once a week. And you’d need an electronic balance.

                    CLARE:   But we can’t hold them on the balance, or it’d affect the reading.

                    JAKE:   Exactly. So you need something called a weighing chamber to stop the mice from running away. It sounds complicated, but actually you can just use a plastic box with holes in the top.

                    CLARE:   OK. So once we’ve measured the weight gain of each mouse we can work out the average for each group, as well as the standard deviation. And then see where we go from there. That sounds cool, I think the students will enjoy it.

                    JAKE:   Yes. One thing…
                    """,
                    [
                        new QuestionSeed(21, "Multiple-Choice", "no real engagement",
                            "How does Clare feel about the students in her Year 12 science class?", "C",
                            "CLARE:   Well, I don’t have discipline problems as such. It’s just that they don’t seem to think that science has anything to do with their lives. It’s depressing. They listen to what I say, and I gave them a test last week and the results weren’t too bad, but there’s no real engagement.",
                            [
                                new OptionSeed("A", "worried that they are not making progress", false),
                                new OptionSeed("B", "challenged by their poor behaviour in class", false),
                                new OptionSeed("C", "frustrated at their lack of interest in the subject", true),
                            ]),
                        new QuestionSeed(22, "Multiple-Choice", "medical records secret",
                            "How does Jake react to Clare's suggestion about an experiment based on children's diet?", "B",
                            "JAKE:   OK, but you’d also need to have access to the children’s medical records and I don’t think people would be happy about that; confidentiality would be an issue. If you could get the right data, the conclusions might be significant, but I suspect it’s just not going to be easy.",
                            [
                                new OptionSeed("A", "He is concerned that the results might not be meaningful.", false),
                                new OptionSeed("B", "He feels some of the data might be difficult to obtain.", true),
                                new OptionSeed("C", "He suspects that the conclusions might be upsetting.", false),
                            ]),
                        new QuestionSeed(23, "Multiple-Choice", "not true for people",
                            "What problem do they agree may be involved in an experiment involving animals?", "A",
                            "CLARE:   But if we found out that, say, a particular diet affects the health of animals, the same thing wouldn’t necessarily be true for people, would it?\nJAKE:   No that’s true, but the findings for any experiment are going to be limited. It’s inevitable.",
                            [
                                new OptionSeed("A", "Any results may not apply to humans.", true),
                                new OptionSeed("B", "It may be complicated to get permission.", false),
                                new OptionSeed("C", "Students may not be happy about animal experiments.", false),
                            ]),
                        new QuestionSeed(24, "Multiple-Choice", "control their own diet",
                            "What question do they decide the experiment should address?", "A",
                            "CLARE:   In fact, maybe the focus could be on whether mice can control their own diet.\nJAKE:   So, what happens when they have access to more sugar, that they don’t really need?\nCLARE:   Exactly. Do they eat it or do they decide to leave it?",
                            [
                                new OptionSeed("A", "Are mice capable of controlling their food intake?", true),
                                new OptionSeed("B", "Does an increase in sugar lead to health problems?", false),
                                new OptionSeed("C", "How much do supplements of different kinds affect health?", false),
                            ]),
                        new QuestionSeed(25, "Multiple-Choice", "more active, wheel",
                            "Clare might also consider doing another experiment involving", "C",
                            "JAKE:   Great. Then later on, you could do a follow-up experiment adding another variable. Like, you could give some of the mice the chance to be more active, running on a wheel or something, and the others just sit around and don’t do much.\nCLARE:   ... But I think your idea would be more interesting, I might think about that some more.",
                            [
                                new OptionSeed("A", "other types of food supplement.", false),
                                new OptionSeed("B", "different genetic strains of mice.", false),
                                new OptionSeed("C", "varying amounts of exercise.", true),
                            ]),
                        new QuestionSeed(26, "Multiple-Choice", "all young ones",
                            "Jake says that the mice used in the experiment should all be", "A",
                            "JAKE:   I’d say about 12. And all young ones, not a mixture of old and young.",
                            [
                                new OptionSeed("A", "young.", true),
                                new OptionSeed("B", "male.", false),
                                new OptionSeed("C", "the same weight.", false),
                            ]),
                        new QuestionSeed(27, "Multiple-Choice", "use food colouring",
                            "How will Clare tell the two groups of mice apart?", "B",
                            "JAKE:   You could use food colouring, that wouldn’t hurt them.\nCLARE:   Perfect.",
                            [
                                new OptionSeed("A", "by putting a tag on each mouse", false),
                                new OptionSeed("B", "by using food colouring", true),
                                new OptionSeed("C", "by choosing mice of different colours", false),
                            ]),
                        new QuestionSeed(28, "Multiple-Choice", "just ordinary mouse food",
                            "What will the mice in Group A be given to eat?", "C",
                            "CLARE:   Then each group would go into a separate cage, and one group, let’s call them group A, would be the control group. So they’d just have ordinary mouse food.",
                            [
                                new OptionSeed("A", "cereal with sugar", false),
                                new OptionSeed("B", "mouse food with extra sugar", false),
                                new OptionSeed("C", "ordinary mouse food only", true),
                            ]),
                        new QuestionSeed(29, "Multiple-Choice", "once a week",
                            "How often does Jake think the mice should be weighed?", "B",
                            "JAKE:   Hmm. Then you’d need to weigh the mice, I should think once a week.",
                            [
                                new OptionSeed("A", "every day", false),
                                new OptionSeed("B", "once a week", true),
                                new OptionSeed("C", "only at the end of the experiment", false),
                            ]),
                        new QuestionSeed(30, "Multiple-Choice", "just use a plastic box",
                            "What does Jake say about the weighing chamber?", "A",
                            "JAKE:   So you need something called a weighing chamber to stop the mice from running away. It sounds complicated, but actually you can just use a plastic box with holes in the top.",
                            [
                                new OptionSeed("A", "A simple plastic box can be used.", true),
                                new OptionSeed("B", "It must be bought from a special shop.", false),
                                new OptionSeed("C", "It may frighten the mice.", false),
                            ]),
                    ]),

                // -------------------- PART 4 (Q31–Q40) --------------------
                new ExerciseSeed(
                    21,
                    "Microplastics",
                    "4",
                    "/audio/cam19-test3-part4.mp3",
                    """
                    In today’s lecture, I’m going to be talking about microplastics.

                    Microplastics are tiny pieces of plastic smaller than five millimetres in size. Recently there’s been a greater awareness that there are large quantities of plastic waste – big and small – in the environment. The amount of plastic waste in the oceans has received widespread attention, but far less is known about the effects of microplastics in freshwater and particularly in soil.

                    Microplastics can enter the environment via a number of different sources. Threads and microfibres detach from synthetic clothing every time they’re put in a washing machine, and these find their way into the water system. Other sources include big pieces of plastic waste that are already in the environment, and these break down into microscopic particles over a period of time. On a larger scale, factory waste is another route, as are tyres which wear down as cars, lorries and so on travel along road surfaces.

                    We already understand some of the impacts of microplastics from studies involving fish and other animals. There is evidence that microplastics harm small creatures in a variety of ways, such as by damaging their mouths,, or by impairing their ability to feed, for example when microplastics get lodged in their digestive system.

                    Surprisingly perhaps, it is likely that humans consume microplastics, as these have been detected in a wide range of food and drink products, including bottled water, as well as in water that comes direct from the tap. What’s more, salt and many kinds of seafood have also been found to contain microplastics.

                    However, it’s important to underline that there is not yet conclusive proof that microplastics cause significant harm to people. In many countries, including here in the UK, there is legislation which prevents manufacturers from adding plastic microbeads to shower gels, facial cleansers and toothpaste.

                    It is very difficult to accurately estimate the total amount of microplastic particles in the soil as they can be hard to detect, but we do know they are carried in the air and deposited in the soil by rain. What’s more, many of the fertilisers used by both farmers and gardeners contain microplastics.

                    -----------------------------------------------

                    A team from the Anglia Ruskin University in Cambridge has carried out a study of the effects of microplastics on the digestive tracts of earthworms. These worms, which live in topsoil, are an essential component of our agricultural system. By feeding on soil, they mix nutrients into it, thereby making it more fertile.

                    The researchers set out to discover whether the introduction of microplastics into the soil – and the subsequent ingestion of these by earthworms – would impact soil quality and ultimately inhibit plant growth. The short answer was, yes, it did. After placing three different types of microplastic particles into the soil, they planted perennial rye grass. The particles of microplastic, which included biodegradable PLA and conventional high-density polyethylene, or HDPE, were then ingested by the earthworms in the soil. The result was that the worms lost weight rapidly. What’s more, a lower percentage than normal of the rye grass seeds germinated, and the researchers concluded that this was a direct result of the earthworms being unable to fulfil their normal role in making soil more fertile. The team also discovered that there was an increase in the amount of acid found in the soil,, and this was attributed mainly to the microplastic particles from conventional HDPE plastic.

                    The conclusions of the study make for very interesting reading – I’ve included the reference in the notes to give you at the end of this session. To summarise, the authors proposed the idea that we need to regard soil as we would regard any other process in nature. This means we should accept the implications of soil being dependent on decaying and dead matter constantly being passed through the bodies of earthworms. That is, when soil becomes impoverished by the presence of microplastics, not only ecosystems but also the whole of society are negatively impacted.
                    """,
                    [
                        new QuestionSeed(31, "Note-Completion-Part-4", "synthetic clothing",
                            "## Microplastics\n## Where microplastics come from\n- fibres from some [1] during washing", "clothing/clothes",
                            "Threads and microfibres detach from synthetic clothing every time they’re put in a washing machine, and these find their way into the water system."),
                        new QuestionSeed(32, "Note-Completion-Part-4", "damaging their mouths",
                            "## Effects of microplastics\n- They cause injuries to the [1] of wildlife and affect their digestive systems.", "mouths",
                            "There is evidence that microplastics harm small creatures in a variety of ways, such as by damaging their mouths, or by impairing their ability to feed, for example when microplastics get lodged in their digestive system."),
                        new QuestionSeed(33, "Note-Completion-Part-4", "salt and seafood",
                            "- They enter the food chain, e.g., in bottled and tap water, [1] and seafood.", "salt",
                            "What’s more, salt and many kinds of seafood have also been found to contain microplastics."),
                        new QuestionSeed(34, "Note-Completion-Part-4", "cleansers toothpaste",
                            "- They may not affect human health, but they are already banned in skin cleaning products and [1] in some countries.", "toothpaste",
                            "In many countries, including here in the UK, there is legislation which prevents manufacturers from adding plastic microbeads to shower gels, facial cleansers and toothpaste."),
                        new QuestionSeed(35, "Note-Completion-Part-4", "fertilisers/fertilizers",
                            "- Microplastics enter the soil through the air, rain and [1].", "fertilisers/fertilizers",
                            "What’s more, many of the fertilisers used by both farmers and gardeners contain microplastics."),
                        new QuestionSeed(36, "Note-Completion-Part-4", "mix nutrients into it",
                            "## Microplastics in the soil – a study by Anglia Ruskin University\n- Earthworms are important because they add [1] to the soil.", "nutrients",
                            "By feeding on soil, they mix nutrients into it, thereby making it more fertile."),
                        new QuestionSeed(37, "Note-Completion-Part-4", "inhibit plant growth",
                            "- The study aimed to find whether microplastics in earthworms affect the [1] of plants.", "growth",
                            "The researchers set out to discover whether the introduction of microplastics into the soil – and the subsequent ingestion of these by earthworms – would impact soil quality and ultimately inhibit plant growth."),
                        new QuestionSeed(38, "Note-Completion-Part-4", "lost weight rapidly",
                            "- The study found that microplastics caused: [1] loss in earthworms", "weight",
                            "The result was that the worms lost weight rapidly."),
                        new QuestionSeed(39, "Note-Completion-Part-4", "amount of acid",
                            "- fewer seeds to germinate\n- a rise in the level of [1] in the soil.", "acid",
                            "The team also discovered that there was an increase in the amount of acid found in the soil, and this was attributed mainly to the microplastic particles from conventional HDPE plastic."),
                        new QuestionSeed(40, "Note-Completion-Part-4", "ecosystems; society",
                            "- The study concluded: soil should be seen as an important natural process; changes to soil damage both ecosystems and [1].", "society",
                            "That is, when soil becomes impoverished by the presence of microplastics, not only ecosystems but also the whole of society are negatively impacted."),
                    ]),
            ]),

        // =====================================================================
        // Cambridge 19 - Listening Test 4
        // =====================================================================
        new TestSeed(
            "Cambridge 19 - Listening Test 4",
            DefaultImageUrl,
            [
                // -------------------- PART 1 (Q1–Q10) --------------------
                new ExerciseSeed(
                    14,
                    "First day at work",
                    "1",
                    "/audio/cam19-test4-part1.mp3",
                    """
                    KAEDEN:   Hello Charlotte. I’m Kaeden, one of the supervisors. Welcome to the team.

                    CHARLOTTE:   Hi Aiden.

                    KAEDEN:   It’s Kaeden.

                    CHARLOTTE:   I’m so sorry.

                    KAEDEN:   Don’t worry. People often get my name wrong; they never know how to spell it. It’s K-A-E-D-E-N, in case you ever need to write it.

                    CHARLOTTE:   I’ll try and remember.

                    KAEDEN:   So, there are a few practical things you need to sort out this morning. Then I’ll show you what you’re going to do today.

                    CHARLOTTE:   The email I received said to go to the front desk, to show my letter of appointment and pick up my badge.

                    KAEDEN:   You’ll need that for the staffroom and other areas of the supermarket where shoppers aren’t allowed. So, after you’ve finished at the front desk, I’ll take you to the staffroom. Put your coat and rucksack in one of the lockers there. Take whichever one is free.

                    CHARLOTTE:   Will I have a key?

                    KAEDEN:   Yes. Try not to lose it. At the end of the day, leave it in the door for the next person to use.

                    CHARLOTTE:   Will do.

                    KAEDEN:   You also need to go to the HR department to see Tiffany. She’s really helpful.

                    CHARLOTTE:   I was told to bring my passport with me. HR need to take a note of the number in it.

                    KAEDEN:   That’s right. Or you can show your ID card.

                    CHARLOTTE:   I don’t have one of those.

                    KAEDEN:   OK. Tiffany will give you a uniform. They have lots in different sizes, so you just tell her what you need. I won’t come with you to HR – I’ve got to go and sort something else out. Problem with a bread slicer.

                    CHARLOTTE:   Is the HR office near the staffroom?

                    KAEDEN:   The staffroom’s on the first floor, and HR are a couple of floors above that, on the third floor. There’s a staircase outside the staffroom.

                    CHARLOTTE:   OK.

                    KAEDEN:   When you’ve finished with HR, come and find me in the bakery section of the shop.

                    CHARLOTTE:   I’m looking forward to getting started.

                    KAEDEN:   I’ll just give you my phone number, in case you can’t find me. Have you got your phone there?

                    CHARLOTTE:   Yes … OK, ready.

                    KAEDEN:   It’s oh-four-one-two double-six-five nine-oh-three.

                    CHARLOTTE:   OK, done.

                    ----------------------------

                    KAEDEN:   So, Charlotte, your tasks today are in the bakery section, on the sushi counter, and on the meat and fish counters. The first job is to check sell-by dates on the bread and cakes. If any of the dates are today’s, put a new price label on the packaging.

                    CHARLOTTE:   What if any of the labels are yesterday’s dates, or older? Do I throw those items away?

                    KAEDEN:   Yes, but that shouldn’t happen – we check the stock every day. When something needs a new price label, put a yellow one on the package, next to the original price.

                    CHARLOTTE:   OK.

                    KAEDEN:   After that, you’ll go to the sushi takeaway counter.

                    CHARLOTTE:   Will I be preparing boxes of food?

                    KAEDEN:   For today, you’ll just be helping the staff.

                    CHARLOTTE:   Yes, of course.

                    KAEDEN:   You’ll see lots of flat cardboard boxes at one end of the counter. Beneath those is where we keep the plastic boxes -we run out of those really quickly, so you should bring more from the storeroom.

                    CHARLOTTE:   Is that my only task on the sushi counter?

                    KAEDEN:   No. You also need to clean the area where they prepare the dishes. There are cloths and bottles of spray by the sink. Oh, and please make sure you clean that too.

                    CHARLOTTE:   Sure. That’s important, isn’t it?

                    KAEDEN:   Absolutely. But you mustn’t wash up knives. You have to do some training before you’re allowed to touch sharp objects.

                    CHARLOTTE:   What should I do if there are any?

                    KAEDEN:   Ask someone to put them in the dishwasher.

                    CHARLOTTE:   OK, thanks. I don’t want to get anything wrong.

                    KAEDEN:   Don’t worry. You’ll be fine. And I’ll be around to help.

                    CHARLOTTE:   Right.

                    KAEDEN:   Finally, the meat and fish counters. You need to clean the area where staff serve customers, including wiping the weighing scales.

                    CHARLOTTE:   OK. Anything else?

                    KAEDEN:   The fish is laid on ice, but when that starts to melt, you’ll need to get more from the cold-room.

                    CHARLOTTE:   I know the staff on the food counters wear a hat. Will that be the same for me?

                    KAEDEN:   You won’t be serving customers directly, so no. But make sure you put on thermal gloves when you take anything out of the cold-room. The temperature’s low enough in there to get frostbite from touching things.

                    CHARLOTTE:   Understood.
                    """,
                    [
                        new QuestionSeed(1, "Note-Completion", "K-A-E-D-E-N",
                            "## First day at work\n- Name of supervisor: [1]", "Kaeden",
                            "KAEDEN:   It’s Kaeden. ... It’s K-A-E-D-E-N, in case you ever need to write it."),
                        new QuestionSeed(2, "Note-Completion", "one of the lockers",
                            "- Where to leave coat and bag: use [1] in staffroom", "locker/lockers/a locker",
                            "KAEDEN:   So, after you’ve finished at the front desk, I’ll take you to the staffroom. Put your coat and rucksack in one of the lockers there. Take whichever one is free."),
                        new QuestionSeed(3, "Note-Completion", "passport number",
                            "- See Tiffany in HR: to give [1] number", "passport",
                            "CHARLOTTE:   I was told to bring my passport with me. HR need to take a note of the number in it."),
                        new QuestionSeed(4, "Note-Completion", "give you a uniform",
                            "- to collect [1]", "uniform",
                            "KAEDEN:   OK. Tiffany will give you a uniform. They have lots in different sizes, so you just tell her what you need."),
                        new QuestionSeed(5, "Note-Completion", "on the third floor",
                            "- Location of HR office: on [1] floor", "third/3rd",
                            "KAEDEN:   The staffroom’s on the first floor, and HR are a couple of floors above that, on the third floor. There’s a staircase outside the staffroom."),
                        new QuestionSeed(6, "Note-Completion", "0412 665 903",
                            "- Supervisor's mobile number: [1]", "0412 665 903/0412665903",
                            "KAEDEN:   It’s oh-four-one-two double-six-five nine-oh-three."),
                        new QuestionSeed(7, "Note-Completion", "put a yellow one",
                            "## Responsibilities – Bakery section\n- Task 1: Check sell-by dates | Task 2: Change price labels | Notes: Use [1] labels", "yellow",
                            "KAEDEN:   When something needs a new price label, put a yellow one on the package, next to the original price."),
                        new QuestionSeed(8, "Note-Completion", "keep the plastic boxes",
                            "## Responsibilities – Sushi takeaway counter\n- Task 1: Re-stock with [1] boxes if needed | Task 2: Wipe preparation area and clean the sink | Notes: Do not clean any knives", "plastic",
                            "KAEDEN:   You’ll see lots of flat cardboard boxes at one end of the counter. Beneath those is where we keep the plastic boxes -we run out of those really quickly, so you should bring more from the storeroom."),
                        new QuestionSeed(9, "Note-Completion", "fish is laid on ice",
                            "## Responsibilities – Meat and fish counters\n- Task 1: Clean the serving area, including the weighing scales | Task 2: Collect [1] for the fish from the cold-room", "ice",
                            "KAEDEN:   The fish is laid on ice, but when that starts to melt, you’ll need to get more from the cold-room."),
                        new QuestionSeed(10, "Note-Completion", "thermal gloves",
                            "- Notes: Must wear special [1]", "gloves",
                            "KAEDEN:   But make sure you put on thermal gloves when you take anything out of the cold-room. The temperature’s low enough in there to get frostbite from touching things."),
                    ]),

                // -------------------- PART 2 (Q11–Q20) --------------------
                new ExerciseSeed(
                    17,
                    "Compton Park Runners Club",
                    "2",
                    "/audio/cam19-test4-part2.mp3",
                    """
                    My name’s Liz Fuller and I’m a running coach with Compton Park Runners Club.

                    Welcome to my podcast. If you’re thinking about taking up running – I’m here to help.

                    There are many training programmes available online which aim to help people build up to running 5 kilometres. Some of them are great and thousands of people of all ages are taking part in 5-kilometre races across the country as a result. People like them because they’re easy to follow and don’t push them too hard. However, they don’t work for everyone – especially if you suffer from something like a heart condition or asthma, because they’re aimed at people with average fitness and running ability. Another thing is that everyone is different – and if you have any specific questions related to your needs, there’s no one to provide any answers.

                    I have a couple of simple tips I always give to new runners. I expect you’ve been told to run very slowly until your fitness increases – well, I find that can prevent progress. You should run at a speed that feels comfortable, but time yourself and try to run a bit faster each time. Listening to music can be very helpful – it takes your mind off things and helps your body get into a rhythm. I’d say that is better than running with a friend – especially as most people are competitive and that’s not what you want when you’re just starting. I don’t think the time of day is especially important – some people are better in the evening, while others are morning people – but you need to be consistent, so aim to train regularly -twice a week is enough to begin with.

                    ------------------------------------------------

                    New members often say to me that they’ve been put off running either because they lack confidence, or they don’t have time, or they think they dislike running. Ceri, for example, joined the club two years ago at the age of 40. She’d always enjoyed running at school but wasn’t sure if she’d be able to do it. She was worried about being left behind and being the slowest runner. But she says she was made to feel so welcome she soon forgot all about that.

                    James had always hated the idea of running but a friend encouraged him to come along for a taster session and he hasn’t looked back. He never misses a training session despite having a really demanding job.

                    Leo was worried about having to commit himself to training sessions every week and wasn’t sure he’d be able to fit training into his busy schedule. But after experiencing a lot of stress at work he came along to us and gave it a go. Now he says he feels much more relaxed and he looks forward to his weekly run.

                    Mark is quite typical of our new members. He’s never considered himself to be a sporty person and it was only when he retired that he decided to take up the challenge of trying to run 5 kilometres. It took him months to find the courage to contact us but felt reassured immediately as there were other people his age who were only just taking up running for the first time.

                    My own journey hasn’t been easy. I did my first marathon when I was 37, after having had two kids. My husband had been running marathons for years, but I never dreamed I ’d be doing one with him. I managed to complete it in four hours, but I felt like giving up halfway through -it was only the support of the spectators that kept me going.

                    I do think signing up for a race of whatever length is motivating – whether it’s 5K or 25K – because it’s good to have something to work towards and it gives you a sense of achievement. I did my first 10K after only six months, which was certainly very challenging and not something I ’d necessarily recommend. But after you’ve been training for a few weeks, it’s worth putting your name down for a 5K – some people find they only need a few practice runs before taking part in a race, but I’d give yourself a couple of months at least.

                    Well, I hope that’s given . . .
                    """,
                    [
                        new QuestionSeed(11, "Multiple-Choice", "heart condition; no answers",
                            "Which TWO problems with some training programmes for new runners does Liz mention? (Choose TWO letters, A–E)", "C,E",
                            "However, they don’t work for everyone – especially if you suffer from something like a heart condition or asthma, because they’re aimed at people with average fitness and running ability. Another thing is that everyone is different – and if you have any specific questions related to your needs, there’s no one to provide any answers.",
                            [
                                new OptionSeed("A", "There is a risk of serious injury.", false),
                                new OptionSeed("B", "They are unsuitable for certain age groups.", false),
                                new OptionSeed("C", "They are unsuitable for people with health issues.", true),
                                new OptionSeed("D", "It is difficult to stay motivated.", false),
                                new OptionSeed("E", "There is a lack of individual support.", true),
                            ]),
                        new QuestionSeed(13, "Multiple-Choice", "twice a week; music",
                            "Which TWO tips does Liz recommend for new runners? (Choose TWO letters, A–E)", "A,D",
                            "Listening to music can be very helpful – it takes your mind off things and helps your body get into a rhythm. ... but you need to be consistent, so aim to train regularly -twice a week is enough to begin with.",
                            [
                                new OptionSeed("A", "doing two runs a week", true),
                                new OptionSeed("B", "running in the evening", false),
                                new OptionSeed("C", "going on runs with a friend", false),
                                new OptionSeed("D", "listening to music during runs", true),
                                new OptionSeed("E", "running very slowly", false),
                            ]),
                        new QuestionSeed(15, "Multiple-Choice", "being the slowest runner",
                            "Before she joined the club, Ceri was worried that she would", "A",
                            "She was worried about being left behind and being the slowest runner.",
                            [
                                new OptionSeed("A", "be slower than everyone else.", true),
                                new OptionSeed("B", "be older than everyone else.", false),
                                new OptionSeed("C", "get injured.", false),
                            ]),
                        new QuestionSeed(16, "Multiple-Choice", "a friend encouraged him",
                            "James first came to the club because", "C",
                            "James had always hated the idea of running but a friend encouraged him to come along for a taster session and he hasn’t looked back.",
                            [
                                new OptionSeed("A", "he had a stressful job.", false),
                                new OptionSeed("B", "he had always enjoyed running.", false),
                                new OptionSeed("C", "a friend persuaded him to try it.", true),
                            ]),
                        new QuestionSeed(17, "Multiple-Choice", "feels much more relaxed",
                            "How has running helped Leo?", "B",
                            "But after experiencing a lot of stress at work he came along to us and gave it a go. Now he says he feels much more relaxed and he looks forward to his weekly run.",
                            [
                                new OptionSeed("A", "He has more free time.", false),
                                new OptionSeed("B", "He feels less stressed.", true),
                                new OptionSeed("C", "He sleeps better at night.", false),
                            ]),
                        new QuestionSeed(18, "Multiple-Choice", "when he retired",
                            "When did Mark decide to take up running?", "A",
                            "He’s never considered himself to be a sporty person and it was only when he retired that he decided to take up the challenge of trying to run 5 kilometres.",
                            [
                                new OptionSeed("A", "after he stopped working", true),
                                new OptionSeed("B", "after he had been ill", false),
                                new OptionSeed("C", "after watching a race", false),
                            ]),
                        new QuestionSeed(19, "Multiple-Choice", "support of the spectators",
                            "What does Liz say about running her first marathon?", "C",
                            "I managed to complete it in four hours, but I felt like giving up halfway through -it was only the support of the spectators that kept me going.",
                            [
                                new OptionSeed("A", "It had always been her ambition.", false),
                                new OptionSeed("B", "Her husband persuaded her to do it.", false),
                                new OptionSeed("C", "She nearly gave up before the end.", true),
                            ]),
                        new QuestionSeed(20, "Multiple-Choice", "a few weeks of training",
                            "Liz says new runners should sign up for a race", "B",
                            "But after you’ve been training for a few weeks, it’s worth putting your name down for a 5K – some people find they only need a few practice runs before taking part in a race, but I’d give yourself a couple of months at least.",
                            [
                                new OptionSeed("A", "every six months.", false),
                                new OptionSeed("B", "within a few weeks of taking up running.", true),
                                new OptionSeed("C", "after completing several practice runs.", false),
                            ]),
                    ]),

                // -------------------- PART 3 (Q21–Q30) --------------------
                new ExerciseSeed(
                    30,
                    "Books and bookshops",
                    "3",
                    "/audio/cam19-test4-part3.mp3",
                    """
                    KIERAN:   So Jane – you’ll be off to Denmark soon to do your work placement.

                    JANE:   Yes, I’m really looking forward to it and I’ve just started packing up all my books to put in storage.

                    KIERAN:   Well, I hope they don’t get spoilt.

                    JANE:   It’s OK – my grandfather works in a bookshop and he told me how to pack them.

                    KIERAN:   Oh, that’s helpful.

                    JANE:   He says you have to support the spine otherwise the paper can come away from the cover.

                    KIERAN:   Yeah – that’s obvious.

                    JANE:   He also told me to pack them flat in the box not on their side – again because they can bend and if you leave them like that for, say, a year, it’s quite hard to get them back to their normal shape.

                    KIERAN:   Well, it’s pretty clear that ruins them, but a lot of people just can’t be bothered to protect their books.

                    JANE:   He always says it’s such a shame that publishers don’t use better-quality paper.

                    KIERAN:   It’s the acid in the paper that causes the problem, isn’t it?

                    JANE:   Yeah – that’s why old books go yellow. You know some of the books my grandfather’s given me are like that already.

                    KIERAN:   Oh . . .

                    JANE:   I should dump them really if they’re going to deteriorate further, but I’d feel bad. They’ll always remind me of him. He’s quite a collector, you know.

                    KIERAN:   Well, if they’re important to you . . .

                    JANE:   Yeah – I’d regret just throwing them away.

                    KIERAN:   You know, maybe it’s because I was taught to treasure books . . . but I hate seeing students force open the pages – of paperbacks. They press so hard they end up breaking the spine.

                    JANE:   I know, but unfortunately, paperbacks aren’t designed to last a long time and people know that. Hardbacks aren’t quite as weak.

                    KIERAN:   Yeah, they’re different, I suppose. But I still don’t think people value hardbacks like they used to.

                    JANE:   Well, they aren’t decorative, are they, like other objects. Plus, nowadays, people don’t keep them out on shelves as much as they used to.

                    KIERAN:   That’s such a pity. When I visit someone – if they have, say, a colorful book on a table, it’s the first thing I’m drawn to.

                    JANE:   I agree – and book covers can be a work of art in themselves. Some are really eye-catching.

                    KIERAN:   I’ve always been taught to handle books carefully. If you watch someone take a book off a shelf, well, they usually do it wrong.

                    JANE:   Ah, my grandfather says, you should put your hand right over the top of the book . . . or if you can’t do that, pull the other books on the shelf aside so that you can hold the whole cover.

                    KIERAN:   When did you learn all this?

                    JANE:   He watched me pull a heavy book off the shelf when I was small, and it fell on the floor and broke apart.

                    KIERAN:   Oh dear!

                    KIERAN:   I can still remember it!

                    JANE:   You know what I really like?

                    KIERAN:   What?

                    JANE:   The smell of new books.

                    KIERAN:   Me too.

                    JANE:   My parents used to laugh at me when I was a kid because I loved putting books up to my nose. Almost as much as reading them!

                    KIERAN:   New books aren’t cheap, though, are they?

                    JANE:   I guess we’re lucky we can buy them.

                    KIERAN:   My grandfather stocks second-hand books as well as new ones and they don’t smell quite as good.

                    ------------------------------------------------------

                    KIERAN:   I’d love to have a bookshop like your grandfather. What’s it like?

                    JANE:   Well, it’s quite big – it’s got two floors and an attic, and he stocks all kinds of books really.

                    KIERAN:   I guess he treasures things like first editions and other rare books.

                    JANE:   Yeah – you might think he’d keep those in the attic or somewhere.

                    KIERAN:   . . . so they’d be hidden?

                    JANE:   Yeah. But he likes people to know that he has them. So, he puts them out in the shop but makes sure you need a ladder to get them.

                    KIERAN:   Right. That would prevent any thefts!

                    JANE:   Uhuh.

                    KIERAN:   Does he stock books for children?

                    JANE:   He does. He particularly likes to encourage kids to read; he always says that he used to sit under the stairs as a child with a pile of books and read them all.

                    KIERAN:   Is that where he keeps them, then?

                    JANE:   Not exactly – he’s got a dedicated area on the ground floor with cushions so that parents can enter with their toddlers, go there and spend some time reading to them.

                    KIERAN:   Oh cool.

                    JANE:   And then there’s a place for pushchairs by the front door. And a café if anyone needs refreshments.

                    KIERAN:   That’s good to know.

                    JANE:   As I said, it’s a big shop and there’s a storage area out the back as well.

                    KIERAN:   Oh, what does he keep there? Books he wants to throw away?

                    JANE:   He hardly ever throws anything away – he just leaves unwanted books by the front door for customers to take.

                    KIERAN:   Well, that’s very nice.

                    JANE:   Yeah – and books people or institutions have requested, they all go at the far end.

                    KIERAN:   Oh.

                    JANE:   He thinks it’s best to keep these out of the main shopping area as they’re boxed and new.

                    KIERAN:   Did you get your coursebooks from him?

                    JANE:   Naturally. He stocks books for a lot of the colleges. He used to keep these books on the first floor, but now there’s a new university in my hometown, he’s moved them downstairs to attract the students. They’re actually part of the coffee shop, on low shelves all around it.

                    KIERAN:   Pretty central then. You’ll have to take me there some time!
                    """,
                    [
                        new QuestionSeed(21, "Multiple-Choice", "support the spine",
                            "Kieran thinks the packing advice given by Jane's grandfather is", "A",
                            "JANE:   He says you have to support the spine otherwise the paper can come away from the cover.\nKIERAN:   Yeah – that’s obvious.",
                            [
                                new OptionSeed("A", "common sense.", true),
                                new OptionSeed("B", "hard to follow.", false),
                                new OptionSeed("C", "over-protective.", false),
                            ]),
                        new QuestionSeed(22, "Multiple-Choice", "remind me of him",
                            "How does Jane feel about the books her grandfather has given her?", "C",
                            "JANE:   I should dump them really if they’re going to deteriorate further, but I’d feel bad. They’ll always remind me of him. He’s quite a collector, you know.",
                            [
                                new OptionSeed("A", "They are not worth keeping.", false),
                                new OptionSeed("B", "They should go to a collector.", false),
                                new OptionSeed("C", "They have sentimental value for her.", true),
                            ]),
                        new QuestionSeed(23, "Multiple-Choice", "colorful book on a table",
                            "Jane and Kieran agree that hardback books should be", "A",
                            "KIERAN:   That’s such a pity. When I visit someone – if they have, say, a colorful book on a table, it’s the first thing I’m drawn to.\nJANE:   I agree – and book covers can be a work of art in themselves. Some are really eye-catching.",
                            [
                                new OptionSeed("A", "put out on display.", true),
                                new OptionSeed("B", "given as gifts to visitors.", false),
                                new OptionSeed("C", "more attractively designed.", false),
                            ]),
                        new QuestionSeed(24, "Multiple-Choice", "pull a heavy book; fell",
                            "While talking about taking a book from a shelf, Jane", "B",
                            "JANE:   He watched me pull a heavy book off the shelf when I was small, and it fell on the floor and broke apart. ... I can still remember it!",
                            [
                                new OptionSeed("A", "describes the mistakes other people make doing it.", false),
                                new OptionSeed("B", "reflects on a significant childhood experience.", true),
                                new OptionSeed("C", "explains why some books are easier to remove than others.", false),
                            ]),
                        new QuestionSeed(25, "Multiple-Choice", "new books aren't cheap",
                            "What do Jane and Kieran suggest about new books?", "C",
                            "KIERAN:   New books aren’t cheap, though, are they?\nJANE:   I guess we’re lucky we can buy them.",
                            [
                                new OptionSeed("A", "Their parents liked buying them as presents.", false),
                                new OptionSeed("B", "They would like to buy more of them.", false),
                                new OptionSeed("C", "Not everyone can afford them.", true),
                            ]),
                        new QuestionSeed(26, "Multiple-Choice", "you need a ladder",
                            "Where does Jane’s grandfather keep his rare books?", "B",
                            "JANE:   Yeah. But he likes people to know that he has them. So, he puts them out in the shop but makes sure you need a ladder to get them.",
                            [
                                new OptionSeed("A", "in the attic", false),
                                new OptionSeed("B", "in the shop, but out of easy reach", true),
                                new OptionSeed("C", "in a locked cupboard", false),
                            ]),
                        new QuestionSeed(27, "Multiple-Choice", "spend time reading to them",
                            "What can parents do in the children’s area of the shop?", "A",
                            "JANE:   Not exactly – he’s got a dedicated area on the ground floor with cushions so that parents can enter with their toddlers, go there and spend some time reading to them.",
                            [
                                new OptionSeed("A", "read to their children", true),
                                new OptionSeed("B", "leave their pushchairs", false),
                                new OptionSeed("C", "buy drinks and snacks", false),
                            ]),
                        new QuestionSeed(28, "Multiple-Choice", "for customers to take",
                            "What does Jane’s grandfather do with books he does not want?", "C",
                            "JANE:   He hardly ever throws anything away – he just leaves unwanted books by the front door for customers to take.",
                            [
                                new OptionSeed("A", "He stores them behind the shop.", false),
                                new OptionSeed("B", "He sells them at a lower price.", false),
                                new OptionSeed("C", "He lets customers have them.", true),
                            ]),
                        new QuestionSeed(29, "Multiple-Choice", "out of main shopping area",
                            "Books that people or institutions have ordered are kept", "B",
                            "JANE:   Yeah – and books people or institutions have requested, they all go at the far end.\nJANE:   He thinks it’s best to keep these out of the main shopping area as they’re boxed and new.",
                            [
                                new OptionSeed("A", "by the front door.", false),
                                new OptionSeed("B", "away from the main shopping area.", true),
                                new OptionSeed("C", "on the first floor.", false),
                            ]),
                        new QuestionSeed(30, "Multiple-Choice", "to attract the students",
                            "Why were the coursebooks moved downstairs?", "A",
                            "JANE:   He used to keep these books on the first floor, but now there’s a new university in my hometown, he’s moved them downstairs to attract the students.",
                            [
                                new OptionSeed("A", "to attract students from the new university", true),
                                new OptionSeed("B", "to make room for a café on the first floor", false),
                                new OptionSeed("C", "to protect them from damage", false),
                            ]),
                    ]),

                // -------------------- PART 4 (Q31–Q40) --------------------
                new ExerciseSeed(
                    21,
                    "Tree planting",
                    "4",
                    "/audio/cam19-test4-part4.mp3",
                    """
                    Tree planting now dominates political and popular agendas and is often presented as an easy answer to the climate crisis, as well as a way for business corporations to offset their carbon emissions. But unfortunately, tree planting isn’t as straightforward as some people think. When the wrong trees are planted in the wrong place, it can do considerably more damage than good, failing to help either people or the environment.

                    Reforestation projects are currently being undertaken on a huge scale in many countries and it’s crucial that the right trees are selected. A mix of species should always be planted, typical of the local natural forest ecosystem and including rare and endangered species in order to create a rich ecosystem. It’s important to avoid non-native species that could become invasive. Invasive species are a significant contributor to the current global biodiversity crisis and are often in competition with native species and may threaten their long-term survival.

                    Restoring biodiversity that will maximise carbon capture is key when reforesting an area, but ideally any reforestation project should have several goals. These could include selecting trees that can contribute to wildlife conservation, improve the availability of food for the local community and maintain the stability of soil systems. Meeting as many of these goals as possible, whilst doing no harm to local communities, native ecosystems and vulnerable species, is the sign of a highly successful tree-planting scheme. To ensure the survival and resilience of a planted forest, it’s vital to use tree seeds with appropriate levels of genetic diversity: the amount of genetic variation found within a species essential for their survival. Using seeds with low genetic diversity generally lowers the resilience of restored forests, which can make them vulnerable to disease and unable to adapt to climate change.

                    Choosing the right location for reforestation projects is as important as choosing the right trees. Ultimately, the best area for planting trees would be in formerly forested areas that are in poor condition. It’s better to avoid non-forested landscapes such as natural grasslands, savannas or wetlands as these ecosystems already contribute greatly to capturing carbon. It would also be advantageous to choose an area where trees could provide other benefits, such as recreational spaces. Reforesting areas which are currently exploited for agriculture should be avoided as this often leads to other areas being deforested.

                    --------------------------------------------

                    Large-scale reforestation projects require careful planning. Making the right decisions about where to plant trees depends on having the right information. Having detailed and up-to-date maps identifying high-prioritv areas for intervention is essential. Drone technology is a useful tool in helping to prioritise and monitor areas of degraded forest for restoration. In Brazil, it’s being used to identify and quantify how parts of the Amazon are being devastated by human activities such as rearing cattle and illegal logging.

                    A good example of where the right trees were picked to achieve a restored forest is in Lampang Province in Northern Thailand. A previously forested site which had been degraded through mining was reforested by a cement company together with Chiang Mai University. After spreading 60 cm of topsoil, they planted 14 different native tree species which included several species of fig. Figs are a keystone species because of the critical role they play in maintaining wildlife populations. They are central to tropical reforestation projects as they accelerate the speed of the recovery process by attracting animals and birds which act as natural seed dispersers. This helps to promote diversity through the healthy regrowth of a wide range of plant species. Unlike the majority of fruit trees, figs bear fruit all year round, providing a reliable food source for many species. At this site, for example, after only three rainy seasons, monkeys started visiting to eat the fig fruits, naturally dispersing seeds through defecation.

                    Reforestation projects should always aim to make sure that local communities are consulted and involved in the decision-making process.

                    The restoration of mangrove forests in Madagascar is an example of a project which has succeeded in creating real benefits for the community. Destruction of the mangrove forests had a terrible impact on plant and animal life, and also badly affected the fishing industry, which was a major source of employment for local people living in coastal areas. The reforestation project involved hiring local people to plant and care for the new mangrove trees. Millions of mangrove trees have now been planted which has resulted in the return of a healthy aquatic ecosystem. The mangroves also act as a defence against the increased threat of flooding caused by climate change. What’s more, the local economy is more stable and thousands more Madagascans are now able to send their children to school.

                    One other important point to consider ...
                    """,
                    [
                        new QuestionSeed(31, "Note-Completion-Part-4", "in competition",
                            "## Tree planting\n## Reforestation projects should:\n- include a range of tree species\n- not include invasive species because of possible [1] with native species", "competition",
                            "Invasive species are a significant contributor to the current global biodiversity crisis and are often in competition with native species and may threaten their long-term survival."),
                        new QuestionSeed(32, "Note-Completion-Part-4", "availability of food",
                            "- aim to capture carbon, protect the environment and provide sustainable sources of [1] for local people", "food",
                            "These could include selecting trees that can contribute to wildlife conservation, improve the availability of food for the local community and maintain the stability of soil systems."),
                        new QuestionSeed(33, "Note-Completion-Part-4", "vulnerable to disease",
                            "- use tree seeds with a high genetic diversity to increase resistance to [1] and climate change", "disease",
                            "Using seeds with low genetic diversity generally lowers the resilience of restored forests, which can make them vulnerable to disease and unable to adapt to climate change."),
                        new QuestionSeed(34, "Note-Completion-Part-4", "exploited for agriculture",
                            "- plant trees on previously forested land which is in a bad condition, not select land which is being used for [1]", "agriculture",
                            "Reforesting areas which are currently exploited for agriculture should be avoided as this often leads to other areas being deforested."),
                        new QuestionSeed(35, "Note-Completion-Part-4", "detailed maps",
                            "## Large-scale reforestation projects\n- Base planning decisions on information from accurate [1].", "maps",
                            "Having detailed and up-to-date maps identifying high-prioritv areas for intervention is essential."),
                        new QuestionSeed(36, "Note-Completion-Part-4", "rearing cattle",
                            "- Drones are useful for identifying areas in Brazil which are endangered by keeping [1] and illegal logging.", "cattle",
                            "In Brazil, it’s being used to identify and quantify how parts of the Amazon are being devastated by human activities such as rearing cattle and illegal logging."),
                        new QuestionSeed(37, "Note-Completion-Part-4", "accelerate the speed",
                            "## Lampang Province, Northern Thailand\n- A variety of native fig trees were planted, which are important for supporting many wildlife species and increasing the [1] of recovery by attracting animals and birds", "speed",
                            "They are central to tropical reforestation projects as they accelerate the speed of the recovery process by attracting animals and birds which act as natural seed dispersers."),
                        new QuestionSeed(38, "Note-Completion-Part-4", "monkeys started visiting",
                            "- e.g., [1] were soon attracted to the area.", "monkeys",
                            "At this site, for example, after only three rainy seasons, monkeys started visiting to eat the fig fruits, naturally dispersing seeds through defecation."),
                        new QuestionSeed(39, "Note-Completion-Part-4", "fishing industry",
                            "## Involving local communities\n- Destruction of mangrove forests in Madagascar made it difficult for people to make a living from [1].", "fishing",
                            "Destruction of the mangrove forests had a terrible impact on plant and animal life, and also badly affected the fishing industry, which was a major source of employment for local people living in coastal areas."),
                        new QuestionSeed(40, "Note-Completion-Part-4", "threat of flooding",
                            "- The mangrove reforestation project provided employment for local people, restored a healthy ecosystem and protects against the higher risk of [1].", "flooding",
                            "The mangroves also act as a defence against the increased threat of flooding caused by climate change."),
                    ]),
            ]),
    ];

    public static async Task SeedAsync(AppDbContext context, CancellationToken cancellationToken = default)
    {
        foreach (var testSeed in Tests)
        {
            // Không tạo lại đề đã có: id đề sẽ đổi, bài làm của học viên và chỉnh sửa của admin bị mất.
            if (await context.ListeningTests.IgnoreQueryFilters().AnyAsync(t => t.Title == testSeed.Title, cancellationToken)) continue;
            await SeedTestAsync(context, testSeed, cancellationToken);
        }

        await ListeningPracticeOnlineSeeder.SeedAsync(context, cancellationToken);
    }

    private static async Task SeedTestAsync(
        AppDbContext context,
        TestSeed seed,
        CancellationToken cancellationToken)
    {
        var test = new ListeningTest
        {
            Title = seed.Title,
            ImageUrl = seed.ImageUrl,
            Level = TestLevel,
            CreatedAt = DateTime.Now
        };
        context.ListeningTests.Add(test);
        await context.SaveChangesAsync(cancellationToken);

        foreach (var exerciseSeed in seed.Exercises)
        {
            await SeedExerciseAsync(context, test.Id, exerciseSeed, cancellationToken);
        }
    }

    private static async Task SeedExerciseAsync(
        AppDbContext context,
        int listeningTestId,
        ExerciseSeed seed,
        CancellationToken cancellationToken)
    {
        var exercise = new ListeningExercise
        {
            TopicId = seed.TopicId,
            ListeningTestId = listeningTestId,
            Level = TestLevel,
            Title = seed.Title,
            Passage = seed.Passage,
            ImageUrl = DefaultImageUrl,
            AudioType = DefaultAudioType,
            AudioUrl = seed.AudioUrl,
            Transcript = seed.Transcript,
            CreatedAt = DateTime.Now
        };
        context.ListeningExercises.Add(exercise);
        await context.SaveChangesAsync(cancellationToken);

        foreach (var q in seed.Questions)
        {
            var question = new ListeningQuestion
            {
                ExerciseId = exercise.Id,
                QuestionNumber = (byte)q.Number,
                QuestionType = q.Type,
                Script = q.Script,
                QuestionText = q.QuestionText,
                CorrectAnswer = q.CorrectAnswer,
                Explanation = q.Explanation
            };
            context.ListeningQuestions.Add(question);
            await context.SaveChangesAsync(cancellationToken);

            if (q.Type.StartsWith("Note-Completion", StringComparison.OrdinalIgnoreCase)
                || q.Type.Equals("Fill-in-Blank", StringComparison.OrdinalIgnoreCase))
            {
                context.ListeningFillBlankAnswers.Add(new ListeningFillBlankAnswer
                {
                    QuestionId = question.Id,
                    BlankNumber = 1,
                    CorrectAnswer = q.CorrectAnswer
                });
                await context.SaveChangesAsync(cancellationToken);
            }

            if (q.Options is { Length: > 0 })
            {
                foreach (var opt in q.Options)
                {
                    context.ListeningQuestionOptions.Add(new ListeningQuestionOption
                    {
                        QuestionId = question.Id,
                        OptionKey = opt.Key,
                        OptionText = opt.Text,
                        IsCorrect = opt.IsCorrect
                    });
                }
                await context.SaveChangesAsync(cancellationToken);
            }
        }
    }
}