'use strict';
// The Microsoft app ID of Space Client itself, once Mojang has approved it (see "Starting the game instantly" in the README).
// With an ID here, everyone who downloads the app signs in inside it and Play starts Minecraft straight away.
// It is an ID, not a password, so it is fine for it to be public.
module.exports = process.env.ROCKET_APP_ID || '';
