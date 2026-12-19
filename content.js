// Notfall-Inhalte (ohne KI) und Beispiele für die KI.
// {A} = Angeklagter, {B} = zufälliger anderer Spieler
window.CONTENT = {
  faelle: [
    {
      fall: "{A} wird beschuldigt, auf der Beerdigung der Oma von {B} den Sarg als Bierpong-Tisch benutzt zu haben.",
      indizien: ["Ein Tischtennisball mit Lippenstift im Sargdeckel", "Ein Eintrag im Kondolenzbuch: Becher 6 versenkt, RIP", "Der Pfarrer ist seitdem in Therapie"],
      fragen: ["Wie viele Becher passen auf einen Eichensarg?", "Was hast du der Witwe gesagt, als der Ball in ihren Ausschnitt fiel?", "Warum riecht dein schwarzer Anzug nach Sterni?", "Wer war dein Teampartner?", "Hast du die Oma überhaupt gekannt?", "Was hast du ins Kondolenzbuch geschrieben?", "Warum hast du einen Tischtennisball im Portemonnaie?", "Welches Lied lief, als der Sarg rausgetragen wurde?"],
      schuldig: "{A} hat nach dem dritten Korn den Sarg zum Bierpong-Tisch erklärt und gegen den Pfarrer 6 zu 2 gewonnen. Den letzten Becher hat er mit dem Ruf Für Oma versenkt.",
      unschuldig: "Es war der Pfarrer selbst. {A} stand nur daneben und hat alles gefilmt. Das Video hat inzwischen 40.000 Aufrufe.",
      alibi: "Du warst die ganze Trauerfeier auf dem Klo und hast geweint. Wegen eines Döners.",
      beweis_schuldig: "Auf dem Ball wurden Fingerabdrücke von {A} gefunden. Und Spuren von Kartoffelsalat.",
      beweis_unschuldig: "Ein Handyvideo zeigt, wie der Pfarrer persönlich den ersten Becher aufstellt."
    },
    {
      fall: "{A} soll seine Spermaprobe beim Urologen gegen Joghurt getauscht haben. Der Arzt hat ihm daraufhin eine Laktoseintoleranz diagnostiziert.",
      indizien: ["Ein leerer Becher Ehrmann Almighurt im Wartezimmer-Mülleimer", "Ein kleiner Löffel in der Probendose", "Die Krankenschwester sagt aus: Er hat beim Abgeben gezwinkert"],
      fragen: ["Welche Geschmacksrichtung war es?", "Warum hattest du einen Löffel dabei?", "Wie lange warst du im Kabinchen?", "Was lief im Kabinchen auf dem Fernseher?", "Hast du dem Arzt danach die Hand gegeben?", "Bist du wirklich laktoseintolerant?", "Warum zwinkerst du Krankenschwestern zu?", "Was hast du mit der echten Probe gemacht?"],
      schuldig: "{A} war nach 40 Minuten im Kabinchen erfolglos und hat in Panik den Erdbeer-Joghurt aus seiner Jackentasche geopfert. Den Rest hat er im Wartezimmer gegessen.",
      unschuldig: "Die Probe war echt. Der Joghurt gehörte dem Arzt, der seine Becher seit Jahren verwechselt. Er hat ihn sogar probiert.",
      alibi: "Du hast die Probe wirklich abgegeben, nach nur 3 Minuten. Darauf bist du stolz.",
      beweis_schuldig: "Im Kabinchen wurde ein abgerissener Joghurtdeckel mit den Initialen von {A} gefunden.",
      beweis_unschuldig: "Das Labor meldet: Die Probe enthielt eindeutig Spermien. Erschreckend wenige, aber Spermien."
    },
    {
      fall: "{A} wird angeklagt, sich auf Tinder als Frauenarzt ausgegeben und bei drei Dates seine Fachkenntnis praktisch demonstrieren zu wollen.",
      indizien: ["Ein Tinder-Profil: Dr. med. Liebe, Facharzt für alles unten rum", "Ein bei Amazon gekaufter Arztkittel, Größe S, deutlich zu klein", "Eine Bewertung: Hat Gummihandschuhe zum Italiener mitgebracht"],
      fragen: ["Wo hast du Medizin studiert?", "Was ist ein Spekulum?", "Warum trägst du einen Kittel in Größe S?", "Wie viele Matches hattest du?", "Was hast du beim Italiener bestellt?", "Was ist deine Spezialisierung, Herr Doktor?", "Warum hast du Gummihandschuhe in der Jackentasche?", "Wie hat das dritte Date geendet?"],
      schuldig: "{A} war Dr. med. Liebe. Er hat drei Dates gehabt. Beim dritten hat die Frau ihn als echten Frauenarzt erkannt, weil sie selbst Frauenärztin ist. Sie hat ihm eine Rechnung geschickt.",
      unschuldig: "Das Profil gehörte {B}, der es mit Fotos von {A} angelegt hat, weil er selbst zu hässlich ist. {A} weiß bis heute nichts davon.",
      alibi: "Du benutzt gar kein Tinder. Deine Mutter sucht dir Frauen über Facebook.",
      beweis_schuldig: "Im Handy von {A} ist eine Notiz: Spekulum googeln, vor Freitag.",
      beweis_unschuldig: "Die Profilfotos wurden von einem Handy hochgeladen, das nicht {A} gehört."
    },
    {
      fall: "{A} soll im Altersheim seiner Oma ein illegales Speed-Dating veranstaltet und 20 Euro Eintritt pro Rollator genommen haben.",
      indizien: ["Eine Kasse mit 340 Euro in Münzen, alle feucht", "Ein Flyer: Ü80 Single-Party, Viagra inklusive", "Drei Rentner liegen seitdem auf der Intensivstation. Glücklich."],
      fragen: ["Wie viel hast du eingenommen?", "Wer hat das Viagra besorgt?", "Wie lang dauert ein Date mit 85?", "Hat deine Oma auch mitgemacht?", "Wer war das schönste Paar des Abends?", "Warum sind die Münzen feucht?", "Hast du selbst ein Date gehabt?", "Was war die Musik auf der Party?"],
      schuldig: "{A} hat die Party organisiert, weil er Spielschulden hatte. Seine Oma hat drei Telefonnummern bekommen, {A} nur eine. Von einer 91-Jährigen. Sie schreibt ihm immer noch.",
      unschuldig: "Die Oma von {A} hat das alles selbst organisiert. Sie ist die Zuhälterin des Heims. {A} hat nur die Stühle getragen.",
      alibi: "Du warst an dem Abend nachweislich beim Bowling. Allein. Wie immer.",
      beweis_schuldig: "Auf dem Flyer steht klein: Veranstalter {A}, Bezahlung auch per PayPal.",
      beweis_unschuldig: "Die Pflegerin sagt aus: Die Oma hat alles geplant und die Kasse selbst geführt."
    },
    {
      fall: "{A} wird beschuldigt, auf der Hochzeit von {B} die Gästetoilette in einen Tatort verwandelt zu haben. Die Spurensicherung war zwei Tage vor Ort.",
      indizien: ["Ein Abdruck einer Herrensneakers, Größe 44, an der Decke", "Ein leeres Glas Chili-Bohnen auf dem Klodeckel", "Der Fotograf hat seitdem kein Geruchsempfinden mehr"],
      fragen: ["Was hast du beim Hochzeitsessen gegessen?", "Welche Schuhgröße hast du?", "Wie kommt ein Schuhabdruck an die Decke?", "Wann warst du zuletzt auf der Toilette?", "Warum hast du Chilibohnen auf eine Hochzeit mitgebracht?", "Hast du danach noch getanzt?", "Was hast du der Braut gesagt?", "Riecht hier gerade was?"],
      schuldig: "{A} hat drei Teller Chili-Bohnen gegessen und dann die Gästetoilette für 47 Minuten besetzt. Den Schuhabdruck an der Decke kann sich niemand erklären, auch die Physik nicht.",
      unschuldig: "Es war die Braut. {A} hat sie rausgehen sehen und schweigt seitdem aus Ehrgefühl.",
      alibi: "Du warst die ganze Zeit an der Bar und hast mit der Tante der Braut geknutscht.",
      beweis_schuldig: "Die Schuhgröße am Tatort passt exakt zu {A}. Und er hat als Einziger Chili mitgebracht.",
      beweis_unschuldig: "Auf dem Klodeckel wurde Brautkleid-Glitzer gefunden. Viel Glitzer."
    },
    {
      fall: "{A} soll seinem Therapeuten so viel erzählt haben, dass der Therapeut jetzt selbst in Therapie ist. Bei {B}.",
      indizien: ["Ein Notizblock des Therapeuten, auf dem nur steht: Warum, Gott, warum", "Eine Rechnung über 47 Sitzungen, alle Notfall", "Eine Sprachnachricht, in der jemand 9 Minuten nur Mama sagt"],
      fragen: ["Worüber redest du mit deinem Therapeuten?", "Wie oft hast du in der Therapie geweint?", "Was ist dein dunkelstes Geheimnis? Kurzfassung.", "Was hat deine Mutter damit zu tun?", "Warum 47 Sitzungen?", "Was hast du in der letzten Sitzung erzählt?", "Hast du den Therapeuten mal angefasst?", "Bist du ein Notfall?"],
      schuldig: "{A} hat dem Therapeuten in Sitzung 46 von seinem Wochenende in Amsterdam erzählt. Der Therapeut hat noch am selben Tag gekündigt und ist ins Kloster gegangen.",
      unschuldig: "{A} war nie in Therapie. Der Therapeut hat ihn nur einmal im Fitnessstudio unter der Dusche gesehen. Das hat gereicht.",
      alibi: "Du warst noch nie bei einem Therapeuten. Du verarbeitest alles mit Bier.",
      beweis_schuldig: "Auf der Sprachnachricht ist eindeutig die Stimme von {A} zu hören.",
      beweis_unschuldig: "Die Rechnung ist auf einen anderen Namen ausgestellt. Den Namen will das Gericht nicht vorlesen."
    }
  ],
  paragraphen: ["§ 69 Abs. 4 Partystrafgesetzbuch", "§ 420 Gesetz gegen grobe Peinlichkeit", "§ 187b Unzucht mit dem eigenen Ego", "§ 666 Verordnung über männliches Fehlverhalten", "§ 88 Abs. 2 Anstandslosigkeitsgesetz", "§ 303 Schamlosigkeit in einem besonders schweren Fall"],
  strafen: [
    "{X} muss bis Mitternacht jeden Satz mit Euer Ehren beginnen.",
    "{X} trägt der Runde ein Liebesgedicht über den Richter vor. Vier Zeilen. Mit Augenkontakt.",
    "{X} darf bis zur nächsten Runde nur flüstern.",
    "{X} spielt die nächste Runde stehend, eine Hand auf dem Herzen.",
    "{X} imitiert 20 Sekunden lang den letzten Ex-Partner. Die Jury bewertet.",
    "{X} wählt: zwei Schlucke oder zehn Liegestütze. Das Gericht schaut zu.",
    "{X} wird zum Diener des Gewinners bis zur nächsten Runde. Getränke holen inklusive.",
    "{X} erklärt in 30 Sekunden, warum er eigentlich ein guter Mensch ist. Niemand glaubt es."
  ],
  urteile_schuldig: ["Die Beweislage ist erdrückend. Wie Ihr Mundgeruch.", "Die Verteidigung war so überzeugend wie ein Toupet im Sturm.", "Das Gericht hätte Sie auch ohne Beweise verurteilt. Aus Prinzip."],
  urteile_frei: ["Mangels Beweisen frei. Aber das Gericht weiß Bescheid.", "Freispruch. Bitte verlassen Sie den Saal, bevor das Gericht seine Meinung ändert.", "Frei. Die Geschworenen waren zu dumm für eine Verurteilung."],
  intro: "Ruhe im Saal! Hier spricht Richter Gnadenlos. So läuft das. Einer von euch wird angeklagt. Ob er es wirklich war, weiß nur er selbst. Und ein Insider unter den Geschworenen. Erst erzählt der Angeklagte seine Version. Dann stellt ihr eure Fragen, und er muss jede einzeln beantworten. Am Ende stimmt ihr ab, ich fälle das Urteil, und dann kommt die Wahrheit ans Licht. Oben auf eurem Handy steht immer, wer gerade dran ist. Wenn es gelb blinkt, bist du dran. Die Verhandlung ist eröffnet!",
  titel: ["Die goldene Lügenzunge", "Stammkunde der Justiz", "Der Unbestechliche", "Der ewige Verdächtige", "Anwalt des Teufels", "Moralischer Totalschaden", "Unschuldslamm mit Vorstrafen", "Der Pokerface-Kriminelle"]
};
