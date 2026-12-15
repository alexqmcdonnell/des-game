# Des Simulator

A family party game for Des. Each player is their own Des and takes three turns at a random minigame; the final round is worth double.

`index.html` is the whole game. Open it from any static web host.

"Everyone's phone" mode shares a room through a Firebase Realtime Database (project `des-simulator-41f97`) using its plain web API, so players need no accounts. The database address is the `DES_DB` line near the end of `index.html`. Its open-access rules expire on 2027-01-14; after that, renew them in the Firebase console under Realtime Database > Rules.
