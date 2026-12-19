# Richter Gnadenlos – Die KI-Gerichtsshow

Partyspiel für 3 bis 12 Leute. Der Laptop am Fernseher ist der Gerichtssaal, alle anderen spielen mit dem Handy (QR-Code scannen, keine App).

**Spielen:** https://robinthehouse.github.io/Gaming-Abend-/

- KI-Richter: Claude über Puter (kostenlos, einmal anmelden) oder eigener Anthropic-API-Key. Fällt die KI aus, übernimmt automatisch der eingebaute Notfall-Richter.
- Handys verbinden sich über einen öffentlichen MQTT-Dienst (HiveMQ, Ausweich: EMQX, Mosquitto).
- Steuerung am Laptop: Leertaste oder Pfeil rechts = Weiter.
