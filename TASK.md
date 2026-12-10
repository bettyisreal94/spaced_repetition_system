# Task Definition

I would like to create a spaced-repeated system to help me learn using flashcards.

The current goal is to break down the tickets to implement this system.

The following sections will explain how the application should look like and the technical specs that should be followed during implementation.

Ask questions if you need clarifications. Keep your voice active, avoiding marketing terms and em-dashes when writing. Read as much code as possible before writing your action plan with the separate tickets for each task. The tickets should be small enough such that each ticket is easy to test and review. Don't be afraid to create a lot of tickets to cover everything.

Write your results to a file called `TODO.md`.


# Technical Specs

This system is going to be an offline-first static webapp. It should use only vanilla HTML, CSS and Javascript. 

It should be possible for the user to connect to their own BaaS instance. The source code for it can be found on `./tmp/baas`. There is an example static webapp on `./tmp/fpcl` that follows a similar pattern for this.


# Application Specs

The main page should list all _decks_ available to the user. The list should give two options to the user: either they edit the deck or they study with the deck while providing the current day.

The main page should also link to the profile page. There should also be a button to download the current deck state if the user is logged in.

When the user is not logged in, the profile page should include:

- a form to let users connect to their BaaS instance and options to either sign up or login to said instance
- a field where users can copy and paste the raw deck information as JSON

When the user is logged in, the profile page should include:

- a button to logoff the application
- a field where users can copy and paste the raw deck information as JSON

The "edit deck" page should let users add and remove _cards_ from the deck. Cards contain two sides: the front (what is shown first) and the back (what is shown second).

The "study deck" page should shuffle the cards and display them in order following the Leitner system and the current study day as provided by the user. Then each card for that day is shown, first the front. Then the user selects the option to flip the crad. Then the back of the card is shown. The user then selects either the "correct" option or the "wrong" option and the card is updated following the Leitner system. Once a study session is complete, the user should be shown a message saying that the session is over and a button linking the user back to the main page.

