'use strict';
// Languages. Each line is: English | Arabic | Spanish | French | German | Portuguese. {0} stands for a name or number.
// Text without a line here stays in English, so a missing translation never hides anything.
const LANGS = { en: 'English', ar: 'العربية', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português' };
const WORDS = `
Instances | النسخ | Instancias | Instances | Instanzen | Instâncias
Mods | المودات | Mods | Mods | Mods | Mods
Resource packs | حزم الموارد | Paquetes de recursos | Packs de ressources | Ressourcenpakete | Pacotes de recursos
Shaders | الشيدرات | Shaders | Shaders | Shader | Shaders
Modpacks | حزم المودات | Modpacks | Modpacks | Modpacks | Modpacks
Servers | الخوادم | Servidores | Serveurs | Server | Servidores
Screenshots | لقطات الشاشة | Capturas | Captures d'écran | Screenshots | Capturas de tela
Emotes | الحركات | Gestos | Emotes | Emotes | Emotes
Skins | السكنات | Skins | Skins | Skins | Skins
Create | إنشاء | Crear | Créer | Erstellen | Criar
Settings | الإعدادات | Ajustes | Paramètres | Einstellungen | Configurações
Signed in as {0} | مسجّل الدخول باسم {0} | Sesión iniciada como {0} | Connecté en tant que {0} | Angemeldet als {0} | Conectado como {0}
{0} orbs | {0} أورب | {0} orbes | {0} orbes | {0} Orbs | {0} orbes
Play | العب | Jugar | Jouer | Spielen | Jogar
Running | قيد التشغيل | En marcha | En cours | Läuft | Em execução
Edit | تعديل | Editar | Modifier | Bearbeiten | Editar
Change version | تغيير الإصدار | Cambiar versión | Changer de version | Version ändern | Mudar versão
Import | استيراد | Importar | Importer | Importieren | Importar
Import an instance | استيراد نسخة | Importar una instancia | Importer une instance | Instanz importieren | Importar uma instância
New instance | نسخة جديدة | Nueva instancia | Nouvelle instance | Neue Instanz | Nova instância
Create instance | إنشاء النسخة | Crear instancia | Créer l'instance | Instanz erstellen | Criar instância
Browse modpacks | تصفح حزم المودات | Ver modpacks | Parcourir les modpacks | Modpacks ansehen | Ver modpacks
Which Minecraft do you play? | أي ماينكرافت تلعب؟ | ¿Qué Minecraft juegas? | À quel Minecraft jouez-vous ? | Welches Minecraft spielst du? | Qual Minecraft você joga?
Any version, with mods, shaders, resource packs and modpacks | أي إصدار، مع المودات والشيدرات وحزم الموارد وحزم المودات | Cualquier versión, con mods, shaders, paquetes de recursos y modpacks | Toutes les versions, avec mods, shaders, packs de ressources et modpacks | Jede Version, mit Mods, Shadern, Ressourcenpaketen und Modpacks | Qualquer versão, com mods, shaders, pacotes de recursos e modpacks
Minecraft for Windows, with add-ons, texture packs and servers | ماينكرافت لويندوز، مع الإضافات وحزم الأنسجة والخوادم | Minecraft para Windows, con complementos, texturas y servidores | Minecraft pour Windows, avec add-ons, packs de textures et serveurs | Minecraft für Windows, mit Add-ons, Texturpaketen und Servern | Minecraft para Windows, com complementos, texturas e servidores
You only need to own the one you play. You can switch any time. | تحتاج فقط إلى امتلاك الإصدار الذي تلعبه. يمكنك التبديل في أي وقت. | Solo necesitas tener el que juegas. Puedes cambiar cuando quieras. | Vous devez seulement posséder celui auquel vous jouez. Vous pouvez changer à tout moment. | Du brauchst nur das, das du spielst. Du kannst jederzeit wechseln. | Você só precisa ter o que joga. Pode trocar quando quiser.
Pick a version and play | اختر إصدارًا والعب | Elige una versión y juega | Choisissez une version et jouez | Version wählen und spielen | Escolha uma versão e jogue
An instance is one Minecraft version with its own mods, packs, shaders and worlds. Make as many as you like; they never mix. | النسخة هي إصدار واحد من ماينكرافت بمودّاته وحزمه وشيدراته وعوالمه. أنشئ ما تشاء، فهي لا تختلط أبدًا. | Una instancia es una versión de Minecraft con sus propios mods, paquetes, shaders y mundos. Crea las que quieras; nunca se mezclan. | Une instance est une version de Minecraft avec ses propres mods, packs, shaders et mondes. Créez-en autant que vous voulez ; elles ne se mélangent jamais. | Eine Instanz ist eine Minecraft-Version mit eigenen Mods, Paketen, Shadern und Welten. Erstelle so viele du willst; sie vermischen sich nie. | Uma instância é uma versão do Minecraft com seus próprios mods, pacotes, shaders e mundos. Crie quantas quiser; elas nunca se misturam.
Installed | المثبّت | Instalado | Installé | Installiert | Instalado
Discover | اكتشف | Descubrir | Découvrir | Entdecken | Descobrir
Version | الإصدار | Versión | Version | Version | Versão
Options | الخيارات | Opciones | Options | Optionen | Opções
Mods {0} | المودات {0} | Mods {0} | Mods {0} | Mods {0} | Mods {0}
Resource packs {0} | حزم الموارد {0} | Paquetes de recursos {0} | Packs de ressources {0} | Ressourcenpakete {0} | Pacotes de recursos {0}
Shaders {0} | الشيدرات {0} | Shaders {0} | Shaders {0} | Shader {0} | Shaders {0}
Recognise files | التعرف على الملفات | Reconocer archivos | Reconnaître les fichiers | Dateien erkennen | Reconhecer arquivos
Add from computer | إضافة من الكمبيوتر | Añadir desde el PC | Ajouter depuis l'ordinateur | Vom Computer hinzufügen | Adicionar do computador
Open a modpack file | فتح ملف حزمة مودات | Abrir un modpack | Ouvrir un fichier modpack | Modpack-Datei öffnen | Abrir um modpack
No mods yet | لا توجد مودات بعد | Aún no hay mods | Pas encore de mods | Noch keine Mods | Nenhum mod ainda
No resource packs yet | لا توجد حزم موارد بعد | Aún no hay paquetes de recursos | Pas encore de packs de ressources | Noch keine Ressourcenpakete | Nenhum pacote de recursos ainda
No shaders yet | لا توجد شيدرات بعد | Aún no hay shaders | Pas encore de shaders | Noch keine Shader | Nenhum shader ainda
Find some in Discover, or drop files anywhere in this window. Space Client checks they match your version first. | ابحث في صفحة اكتشف، أو أفلت الملفات في هذه النافذة. يتحقق Space Client أولًا من توافقها مع إصدارك. | Busca en Descubrir o suelta archivos en esta ventana. Space Client comprueba antes que sirvan para tu versión. | Cherchez dans Découvrir ou déposez des fichiers dans cette fenêtre. Space Client vérifie d'abord qu'ils correspondent à votre version. | Suche unter Entdecken oder ziehe Dateien in dieses Fenster. Space Client prüft zuerst, ob sie zu deiner Version passen. | Procure em Descobrir ou solte arquivos nesta janela. O Space Client verifica antes se servem para a sua versão.
This is plain Minecraft. Add a mod loader in the Version tab to use mods. | هذه ماينكرافت العادية. أضف محمّل مودات من صفحة الإصدار لاستخدام المودات. | Esto es Minecraft normal. Añade un cargador de mods en la pestaña Versión para usar mods. | C'est Minecraft sans mods. Ajoutez un chargeur de mods dans l'onglet Version. | Das ist Minecraft ohne Mods. Füge unter Version einen Mod-Loader hinzu. | Este é o Minecraft puro. Adicione um carregador de mods na aba Versão.
Add a mod loader | إضافة محمّل مودات | Añadir un cargador de mods | Ajouter un chargeur de mods | Mod-Loader hinzufügen | Adicionar um carregador de mods
Find mods | ابحث عن مودات | Buscar mods | Trouver des mods | Mods finden | Encontrar mods
Find resource packs | ابحث عن حزم موارد | Buscar paquetes de recursos | Trouver des packs de ressources | Ressourcenpakete finden | Encontrar pacotes de recursos
Find shaders | ابحث عن شيدرات | Buscar shaders | Trouver des shaders | Shader finden | Encontrar shaders
Remove | إزالة | Quitar | Supprimer | Entfernen | Remover
Install | تثبيت | Instalar | Installer | Installieren | Instalar
Installing… | جارٍ التثبيت… | Instalando… | Installation… | Wird installiert… | Instalando…
Get from | المصدر | Obtener de | Source | Quelle | Obter de
Show more | عرض المزيد | Mostrar más | Afficher plus | Mehr anzeigen | Mostrar mais
Include other versions | تضمين الإصدارات الأخرى | Incluir otras versiones | Inclure les autres versions | Andere Versionen einschließen | Incluir outras versões
Best match | الأكثر صلة | Más relevantes | Pertinence | Beste Treffer | Mais relevantes
Most downloaded | الأكثر تنزيلًا | Más descargados | Les plus téléchargés | Am meisten geladen | Mais baixados
Recently updated | المحدّثة مؤخرًا | Actualizados hace poco | Mis à jour récemment | Kürzlich aktualisiert | Atualizados recentemente
Newest | الأحدث | Más nuevos | Les plus récents | Neueste | Mais novos
Search mods | ابحث في المودات | Buscar mods | Rechercher des mods | Mods suchen | Buscar mods
Search resource packs | ابحث في حزم الموارد | Buscar paquetes de recursos | Rechercher des packs de ressources | Ressourcenpakete suchen | Buscar pacotes de recursos
Search shaders | ابحث في الشيدرات | Buscar shaders | Rechercher des shaders | Shader suchen | Buscar shaders
Search modpacks | ابحث في حزم المودات | Buscar modpacks | Rechercher des modpacks | Modpacks suchen | Buscar modpacks
Searching {0}… | جارٍ البحث في {0}… | Buscando en {0}… | Recherche sur {0}… | Suche auf {0}… | Buscando em {0}…
{0} results | {0} نتيجة | {0} resultados | {0} résultats | {0} Ergebnisse | {0} resultados
{0} results that work on {1} | {0} نتيجة تعمل على {1} | {0} resultados que funcionan en {1} | {0} résultats compatibles avec {1} | {0} Ergebnisse für {1} | {0} resultados que funcionam na {1}
Nothing found. Try a different word. | لم يتم العثور على شيء. جرّب كلمة أخرى. | No se encontró nada. Prueba otra palabra. | Rien trouvé. Essayez un autre mot. | Nichts gefunden. Versuche ein anderes Wort. | Nada encontrado. Tente outra palavra.
{0} · {1} downloads | {0} · {1} تنزيل | {0} · {1} descargas | {0} · {1} téléchargements | {0} · {1} Downloads | {0} · {1} downloads
Not for {0}. Newest: {1} | لا يعمل على {0}. الأحدث: {1} | No es para {0}. Más nueva: {1} | Pas pour {0}. Plus récente : {1} | Nicht für {0}. Neueste: {1} | Não é para {0}. Mais nova: {1}
Only for {0} | فقط لـ {0} | Solo para {0} | Seulement pour {0} | Nur für {0} | Só para {0}
Add to | أضف إلى | Añadir a | Ajouter à | Hinzufügen zu | Adicionar a
See what's installed | عرض المثبّت | Ver lo instalado | Voir ce qui est installé | Installiertes ansehen | Ver o que está instalado
New features, better performance and more. | ميزات جديدة وأداء أفضل والمزيد. | Funciones nuevas, mejor rendimiento y más. | Nouveautés, meilleures performances et plus. | Neue Funktionen, bessere Leistung und mehr. | Novos recursos, melhor desempenho e mais.
Change how blocks, items and menus look. | غيّر شكل المكعبات والأدوات والقوائم. | Cambia el aspecto de bloques, objetos y menús. | Changez l'apparence des blocs, objets et menus. | Ändere das Aussehen von Blöcken, Items und Menüs. | Mude a aparência de blocos, itens e menus.
Better light, water and shadows. Needs the Iris mod, which is one click below. | إضاءة ومياه وظلال أفضل. يحتاج إلى مود Iris، وهو بضغطة واحدة بالأسفل. | Mejor luz, agua y sombras. Necesita el mod Iris, a un clic aquí abajo. | Meilleurs lumière, eau et ombres. Nécessite le mod Iris, en un clic ci-dessous. | Besseres Licht, Wasser und Schatten. Braucht die Mod Iris, unten mit einem Klick. | Luz, água e sombras melhores. Precisa do mod Iris, a um clique abaixo.
Add Iris, so shaders work | أضف Iris لتعمل الشيدرات | Añadir Iris para usar shaders | Ajouter Iris pour les shaders | Iris hinzufügen, damit Shader laufen | Adicionar Iris para usar shaders
Ready-made sets of mods. Each one gets its own instance with the right version. | مجموعات مودات جاهزة. لكل منها نسخة خاصة بالإصدار الصحيح. | Conjuntos de mods listos. Cada uno tiene su propia instancia con la versión correcta. | Ensembles de mods prêts à jouer. Chacun a sa propre instance avec la bonne version. | Fertige Mod-Sammlungen. Jede bekommt eine eigene Instanz mit der richtigen Version. | Conjuntos de mods prontos. Cada um ganha sua própria instância com a versão certa.
Name | الاسم | Nombre | Nom | Name | Nome
Minecraft version | إصدار ماينكرافت | Versión de Minecraft | Version de Minecraft | Minecraft-Version | Versão do Minecraft
Mod loader | محمّل المودات | Cargador de mods | Chargeur de mods | Mod-Loader | Carregador de mods
Loader version | إصدار المحمّل | Versión del cargador | Version du chargeur | Loader-Version | Versão do carregador
None (plain Minecraft) | بدون (ماينكرافت العادية) | Ninguno (Minecraft normal) | Aucun (Minecraft normal) | Keiner (normales Minecraft) | Nenhum (Minecraft puro)
Show snapshots and old betas | إظهار النسخ التجريبية والقديمة | Mostrar snapshots y betas antiguas | Afficher les snapshots et anciennes bêtas | Snapshots und alte Betas zeigen | Mostrar snapshots e betas antigas
Check my files | افحص ملفاتي | Comprobar mis archivos | Vérifier mes fichiers | Meine Dateien prüfen | Verificar meus arquivos
Pick a different version to see what would happen to your mods, packs and shaders. | اختر إصدارًا آخر لترى ما سيحدث لمودّاتك وحزمك وشيدراتك. | Elige otra versión para ver qué pasaría con tus mods, paquetes y shaders. | Choisissez une autre version pour voir ce que deviendraient vos mods, packs et shaders. | Wähle eine andere Version, um zu sehen, was mit deinen Mods, Paketen und Shadern passiert. | Escolha outra versão para ver o que aconteceria com seus mods, pacotes e shaders.
This instance stays on {0} until you change it here. New Minecraft versions never change it for you. | تبقى هذه النسخة على {0} حتى تغيّرها هنا. الإصدارات الجديدة لا تغيّرها تلقائيًا. | Esta instancia sigue en {0} hasta que la cambies aquí. Las versiones nuevas nunca la cambian solas. | Cette instance reste en {0} jusqu'à ce que vous la changiez ici. Les nouvelles versions ne la changent jamais toutes seules. | Diese Instanz bleibt auf {0}, bis du sie hier änderst. Neue Versionen ändern sie nie von selbst. | Esta instância fica na {0} até você mudar aqui. Novas versões nunca a mudam sozinhas.
Moving to {0} | الانتقال إلى {0} | Cambiar a {0} | Passage à {0} | Wechsel zu {0} | Mudar para {0}
Switch to {0} | التبديل إلى {0} | Cambiar a {0} | Passer à {0} | Zu {0} wechseln | Mudar para {0}
Will be updated ({0}) | سيتم تحديثها ({0}) | Se actualizarán ({0}) | Seront mis à jour ({0}) | Werden aktualisiert ({0}) | Serão atualizados ({0})
Already fine ({0}) | متوافقة بالفعل ({0}) | Ya sirven ({0}) | Déjà compatibles ({0}) | Passen schon ({0}) | Já servem ({0})
Can't be checked, stays on ({0}) | لا يمكن فحصها، ستبقى مفعّلة ({0}) | No se pueden comprobar, siguen activos ({0}) | Impossible à vérifier, restent actifs ({0}) | Nicht prüfbar, bleiben an ({0}) | Não dá para verificar, continuam ativos ({0})
No {0} version, will be turned off ({1}) | لا إصدار لـ {0}، سيتم إيقافها ({1}) | Sin versión para {0}, se desactivarán ({1}) | Pas de version {0}, seront désactivés ({1}) | Keine Version für {0}, werden ausgeschaltet ({1}) | Sem versão para {0}, serão desligados ({1})
Worlds can be damaged by going to an older version. Back up any you care about in the instance folder first. | قد تتلف العوالم عند الانتقال إلى إصدار أقدم. انسخ العوالم المهمة احتياطيًا من مجلد النسخة أولًا. | Los mundos pueden dañarse al pasar a una versión anterior. Haz antes una copia de los que te importen. | Les mondes peuvent être abîmés par une version plus ancienne. Sauvegardez d'abord ceux qui comptent. | Welten können beim Wechsel auf eine ältere Version kaputtgehen. Sichere wichtige Welten vorher. | Mundos podem ser danificados ao ir para uma versão mais antiga. Faça antes uma cópia dos importantes.
Memory (MB) | الذاكرة (MB) | Memoria (MB) | Mémoire (Mo) | Arbeitsspeicher (MB) | Memória (MB)
Java arguments | معاملات Java | Argumentos de Java | Arguments Java | Java-Argumente | Argumentos do Java
Save | حفظ | Guardar | Enregistrer | Speichern | Salvar
Saved. | تم الحفظ. | Guardado. | Enregistré. | Gespeichert. | Salvo.
Open folder | فتح المجلد | Abrir carpeta | Ouvrir le dossier | Ordner öffnen | Abrir pasta
Put on desktop | وضع على سطح المكتب | Poner en el escritorio | Mettre sur le bureau | Auf den Desktop | Colocar na área de trabalho
{0} is on your desktop. Open it there to start playing in one go. | {0} على سطح المكتب. افتحها من هناك لبدء اللعب مباشرة. | {0} está en tu escritorio. Ábrelo ahí para jugar directamente. | {0} est sur votre bureau. Ouvrez-le pour jouer directement. | {0} liegt auf deinem Desktop. Öffne es dort, um direkt loszuspielen. | {0} está na área de trabalho. Abra por lá para jogar direto.
Turn this into a modpack | حوّلها إلى حزمة مودات | Convertir en modpack | En faire un modpack | Als Modpack speichern | Transformar em modpack
Export modpack | تصدير حزمة المودات | Exportar modpack | Exporter le modpack | Modpack exportieren | Exportar modpack
Delete | حذف | Eliminar | Supprimer | Löschen | Excluir
Delete instance | حذف النسخة | Eliminar instancia | Supprimer l'instance | Instanz löschen | Excluir instância
Delete {0}? | حذف {0}؟ | ¿Eliminar {0}? | Supprimer {0} ? | {0} löschen? | Excluir {0}?
This permanently deletes its mods, packs, settings, screenshots and worlds. | سيؤدي هذا إلى حذف المودات والحزم والإعدادات ولقطات الشاشة والعوالم نهائيًا. | Esto elimina para siempre sus mods, paquetes, ajustes, capturas y mundos. | Cela supprime définitivement ses mods, packs, réglages, captures et mondes. | Das löscht Mods, Pakete, Einstellungen, Screenshots und Welten endgültig. | Isso exclui para sempre seus mods, pacotes, configurações, capturas e mundos.
Keep it | الاحتفاظ بها | Conservarla | La garder | Behalten | Manter
Delete instance and worlds | حذف النسخة والعوالم | Eliminar instancia y mundos | Supprimer l'instance et les mondes | Instanz und Welten löschen | Excluir instância e mundos
Cancel | إلغاء | Cancelar | Annuler | Abbrechen | Cancelar
Close | إغلاق | Cerrar | Fermer | Schließen | Fechar
Done | تم | Listo | Terminé | Fertig | Pronto
Dismiss | إخفاء | Descartar | Ignorer | Ausblenden | Dispensar
Add | إضافة | Añadir | Ajouter | Hinzufügen | Adicionar
Add it anyway | أضفها على أي حال | Añadir de todos modos | Ajouter quand même | Trotzdem hinzufügen | Adicionar mesmo assim
Made for | مصنوع لـ | Hecho para | Fait pour | Gemacht für | Feito para
Your instance | نسختك | Tu instancia | Votre instance | Deine Instanz | Sua instância
Made for a different version | مصنوع لإصدار مختلف | Hecho para otra versión | Fait pour une autre version | Für eine andere Version gemacht | Feito para outra versão
{0} is for a different version | {0} لإصدار مختلف | {0} es para otra versión | {0} est pour une autre version | {0} ist für eine andere Version | {0} é para outra versão
You can play it in a new instance that matches. Your current one stays as it is. | يمكنك لعبها في نسخة جديدة متوافقة. تبقى نسختك الحالية كما هي. | Puedes usarlo en una instancia nueva que coincida. La actual queda igual. | Vous pouvez y jouer dans une nouvelle instance adaptée. L'actuelle ne change pas. | Du kannst es in einer passenden neuen Instanz spielen. Deine jetzige bleibt, wie sie ist. | Você pode usar em uma nova instância compatível. A atual fica como está.
Most played | الأكثر لعبًا | Más jugados | Les plus joués | Meistgespielt | Mais jogados
Recommended | موصى بها | Recomendados | Recommandés | Empfohlen | Recomendados
Loading servers… | جارٍ تحميل الخوادم… | Cargando servidores… | Chargement des serveurs… | Server werden geladen… | Carregando servidores…
Copy address | نسخ العنوان | Copiar dirección | Copier l'adresse | Adresse kopieren | Copiar endereço
No screenshots yet | لا توجد لقطات بعد | Aún no hay capturas | Pas encore de captures | Noch keine Screenshots | Nenhuma captura ainda
Press F2 in the game to take one. Pictures from all your instances show up here. | اضغط F2 في اللعبة لالتقاط صورة. تظهر هنا صور كل نسخك. | Pulsa F2 en el juego para hacer una. Aquí aparecen las de todas tus instancias. | Appuyez sur F2 en jeu pour en prendre une. Celles de toutes vos instances sont ici. | Drücke im Spiel F2. Hier siehst du die Bilder aus allen Instanzen. | Aperte F2 no jogo para tirar uma. As de todas as suas instâncias aparecem aqui.
Use in this instance | استخدم في هذه النسخة | Usar en esta instancia | Utiliser dans cette instance | In dieser Instanz nutzen | Usar nesta instância
Yours | لديك | Tuyo | À vous | Deins | Seu
Get for {0} orbs | احصل عليها بـ {0} أورب | Conseguir por {0} orbes | Obtenir pour {0} orbes | Für {0} Orbs holen | Obter por {0} orbes
Keep your skins here and change into one when you like. | احفظ سكناتك هنا وبدّل بينها متى شئت. | Guarda aquí tus skins y cámbialas cuando quieras. | Gardez vos skins ici et changez quand vous voulez. | Bewahre deine Skins hier auf und wechsle, wann du willst. | Guarde suas skins aqui e troque quando quiser.
Add a skin file | إضافة ملف سكن | Añadir un archivo de skin | Ajouter un fichier de skin | Skin-Datei hinzufügen | Adicionar arquivo de skin
Copy another player's skin | نسخ سكن لاعب آخر | Copiar la skin de otro jugador | Copier le skin d'un autre joueur | Skin eines Spielers kopieren | Copiar a skin de outro jogador
Player name | اسم اللاعب | Nombre del jugador | Nom du joueur | Spielername | Nome do jogador
Copy | نسخ | Copiar | Copier | Kopieren | Copiar
Wear | ارتداء | Usar | Porter | Anziehen | Usar
Change skin | تغيير السكن | Cambiar skin | Changer de skin | Skin ändern | Mudar skin
Wide arms | أذرع عريضة | Brazos anchos | Bras larges | Breite Arme | Braços largos
Thin arms | أذرع رفيعة | Brazos finos | Bras fins | Schmale Arme | Braços finos
You wear now | ترتدي الآن | Llevas ahora | Vous portez | Du trägst gerade | Você usa agora
Keep a copy | احتفظ بنسخة | Guardar una copia | Garder une copie | Kopie behalten | Guardar uma cópia
Sign in to start | سجّل الدخول للبدء | Inicia sesión para empezar | Connectez-vous pour commencer | Zum Starten anmelden | Entre para começar
Sign in with Microsoft | تسجيل الدخول بحساب Microsoft | Iniciar sesión con Microsoft | Se connecter avec Microsoft | Mit Microsoft anmelden | Entrar com a Microsoft
Use the Microsoft account that owns Minecraft: Java Edition. You sign in inside Mojang's own launcher, so Space Client never sees your password. | استخدم حساب Microsoft الذي يملك Minecraft: Java Edition. تسجّل الدخول في مشغّل Mojang نفسه، لذا لا يرى Space Client كلمة مرورك أبدًا. | Usa la cuenta de Microsoft que tiene Minecraft: Java Edition. Inicias sesión en el launcher de Mojang, así que Space Client nunca ve tu contraseña. | Utilisez le compte Microsoft qui possède Minecraft: Java Edition. La connexion se fait dans le launcher de Mojang, donc Space Client ne voit jamais votre mot de passe. | Nutze das Microsoft-Konto mit Minecraft: Java Edition. Du meldest dich in Mojangs eigenem Launcher an, Space Client sieht dein Passwort nie. | Use a conta Microsoft que tem o Minecraft: Java Edition. Você entra no launcher da Mojang, então o Space Client nunca vê sua senha.
Close the Minecraft Launcher? | إغلاق مشغّل ماينكرافت؟ | ¿Cerrar el launcher de Minecraft? | Fermer le launcher Minecraft ? | Minecraft Launcher schließen? | Fechar o launcher do Minecraft?
It is still open, and it only notices your instance when it starts. Space Client can close it and carry on. | ما زال مفتوحًا، ولا يتعرّف على نسختك إلا عند بدء تشغيله. يمكن لـ Space Client إغلاقه والمتابعة. | Sigue abierto y solo ve tu instancia al arrancar. Space Client puede cerrarlo y continuar. | Il est encore ouvert et ne voit votre instance qu'au démarrage. Space Client peut le fermer et continuer. | Er ist noch offen und erkennt deine Instanz erst beim Start. Space Client kann ihn schließen und weitermachen. | Ele ainda está aberto e só vê sua instância ao iniciar. O Space Client pode fechá-lo e continuar.
Close it and play | أغلقه والعب | Cerrarlo y jugar | Le fermer et jouer | Schließen und spielen | Fechar e jogar
Opening the Minecraft Launcher. Press Play there; "{0}" is selected. | جارٍ فتح مشغّل ماينكرافت. اضغط Play هناك؛ تم اختيار "{0}". | Abriendo el launcher de Minecraft. Pulsa Jugar allí; "{0}" ya está elegido. | Ouverture du launcher Minecraft. Cliquez sur Jouer ; « {0} » est sélectionné. | Minecraft Launcher wird geöffnet. Drücke dort auf Spielen; "{0}" ist ausgewählt. | Abrindo o launcher do Minecraft. Clique em Jogar lá; "{0}" já está selecionado.
Getting the game ready | جارٍ تجهيز اللعبة | Preparando el juego | Préparation du jeu | Spiel wird vorbereitet | Preparando o jogo
Installing | جارٍ التثبيت | Instalando | Installation | Wird installiert | Instalando
Language | اللغة | Idioma | Langue | Sprache | Idioma
Same as this computer | مثل هذا الكمبيوتر | Igual que este equipo | Comme cet ordinateur | Wie dieser Computer | Igual a este computador
Most of the app is translated. Some details, error messages and the editors under Create stay in English. | معظم التطبيق مترجم. تبقى بعض التفاصيل ورسائل الخطأ والمحررات في صفحة إنشاء بالإنجليزية. | Casi toda la app está traducida. Algunos detalles, los errores y los editores de Crear siguen en inglés. | La plupart de l'application est traduite. Certains détails, les erreurs et les éditeurs de Créer restent en anglais. | Das meiste ist übersetzt. Einige Details, Fehlermeldungen und die Editoren unter Erstellen bleiben Englisch. | A maior parte do app está traduzida. Alguns detalhes, erros e os editores em Criar ficam em inglês.
Icon by your name | الأيقونة بجانب اسمك | Icono junto a tu nombre | Icône à côté de votre nom | Symbol neben deinem Namen | Ícone ao lado do seu nome
Show other Space Client players that I use it | إظهار أنني أستخدم Space Client للاعبيه الآخرين | Mostrar a otros jugadores de Space Client que lo uso | Montrer aux autres joueurs de Space Client que je l'utilise | Anderen Space-Client-Spielern zeigen, dass ich es nutze | Mostrar a outros jogadores do Space Client que eu uso
Works in Fabric instances on Minecraft 26.1.2 to 26.4. You can also change it in the game, under Options, Skin Customization. | تعمل في نسخ Fabric على ماينكرافت 26.1.2 إلى 26.4. يمكنك تغييرها أيضًا داخل اللعبة من الخيارات ثم تخصيص السكن. | Funciona en instancias Fabric de Minecraft 26.1.2 a 26.4. También puedes cambiarlo en el juego, en Opciones, Personalización de skin. | Fonctionne dans les instances Fabric de Minecraft 26.1.2 à 26.4. Vous pouvez aussi le changer en jeu, dans Options, Personnalisation du skin. | Geht in Fabric-Instanzen mit Minecraft 26.1.2 bis 26.4. Du kannst es auch im Spiel unter Optionen, Skin-Anpassung ändern. | Funciona em instâncias Fabric do Minecraft 26.1.2 a 26.4. Você também pode mudar no jogo, em Opções, Personalização de skin.
Animations | الحركة | Animaciones | Animations | Animationen | Animações
On | تشغيل | Activadas | Activées | An | Ativadas
Off | إيقاف | Desactivadas | Désactivées | Aus | Desativadas
World | العالم | Mundo | Monde | Welt | Mundo
Moon | القمر | Luna | Lune | Mond | Lua
Mars | المريخ | Marte | Mars | Mars | Marte
Ice | الجليد | Hielo | Glace | Eis | Gelo
Lava | الحمم | Lava | Lave | Lava | Lava
Alien | الفضائي | Alienígena | Extraterrestre | Alien | Alienígena
Background | الخلفية | Fondo | Arrière-plan | Hintergrund | Plano de fundo
Choose a photo | اختر صورة | Elegir una foto | Choisir une photo | Foto wählen | Escolher uma foto
Choose a color | اختر لونًا | Elegir un color | Choisir une couleur | Farbe wählen | Escolher uma cor
Back to normal | العودة إلى الوضع العادي | Volver al normal | Revenir à la normale | Zurücksetzen | Voltar ao normal
The photo stays on this computer. | تبقى الصورة على هذا الكمبيوتر. | La foto se queda en este equipo. | La photo reste sur cet ordinateur. | Das Foto bleibt auf diesem Computer. | A foto fica neste computador.
How Play works | كيف يعمل زر العب | Cómo funciona Jugar | Comment fonctionne Jouer | So funktioniert Spielen | Como funciona o Jogar
Game | اللعبة | Juego | Jeu | Spiel | Jogo
Save settings | حفظ الإعدادات | Guardar ajustes | Enregistrer les paramètres | Einstellungen speichern | Salvar configurações
Name and picture | الاسم والصورة | Nombre e imagen | Nom et image | Name und Bild | Nome e imagem
Choose a picture | اختر صورة | Elegir una imagen | Choisir une image | Bild wählen | Escolher uma imagem
Or pick a pattern | أو اختر نمطًا | O elige un patrón | Ou choisissez un motif | Oder wähle ein Muster | Ou escolha um padrão
Join a server | الانضمام إلى خادم | Entrar en un servidor | Rejoindre un serveur | Server beitreten | Entrar em um servidor
Server address | عنوان الخادم | Dirección del servidor | Adresse du serveur | Serveradresse | Endereço do servidor
Port | المنفذ | Puerto | Port | Port | Porta
Join | انضمام | Entrar | Rejoindre | Beitreten | Entrar
Packs and add-ons | الحزم والإضافات | Paquetes y complementos | Packs et add-ons | Pakete und Add-ons | Pacotes e complementos
Home | الرئيسية | Inicio | Accueil | Start | Início
Switch instance | تبديل النسخة | Cambiar de instancia | Changer d'instance | Instanz wechseln | Trocar de instância
LAUNCH GAME | ابدأ اللعبة | INICIAR JUEGO | LANCER LE JEU | SPIEL STARTEN | INICIAR JOGO
Launch game | ابدأ اللعبة | Iniciar juego | Lancer le jeu | Spiel starten | Iniciar jogo
Good morning, {0} | صباح الخير، {0} | Buenos días, {0} | Bonjour, {0} | Guten Morgen, {0} | Bom dia, {0}
Good afternoon, {0} | مساء الخير، {0} | Buenas tardes, {0} | Bon après-midi, {0} | Guten Tag, {0} | Boa tarde, {0}
Good evening, {0} | مساء الخير، {0} | Buenas noches, {0} | Bonsoir, {0} | Guten Abend, {0} | Boa noite, {0}
Latest news | آخر الأخبار | Últimas noticias | Dernières nouvelles | Neuigkeiten | Últimas notícias
Most played servers | أكثر الخوادم لعبًا | Servidores más jugados | Serveurs les plus joués | Meistgespielte Server | Servidores mais jogados
FPS Boost | تعزيز FPS | Más FPS | Boost de FPS | FPS-Boost | Mais FPS
High | عالٍ | Alto | Élevé | Hoch | Alto
Max | الأقصى | Máximo | Max | Maximum | Máximo
Space Mods profile | ملف Space Mods | Perfil de Space Mods | Profil Space Mods | Space-Mods-Profil | Perfil do Space Mods
Main | الرئيسي | Principal | Principal | Haupt | Principal
Building | البناء | Construcción | Construction | Bauen | Construção
Search instances | ابحث في النسخ | Buscar instancias | Rechercher des instances | Instanzen suchen | Buscar instâncias
Last played | آخر لعب | Jugado por última vez | Dernière partie | Zuletzt gespielt | Jogado por último
Last played {0} | آخر لعب {0} | Jugado por última vez el {0} | Dernière partie le {0} | Zuletzt gespielt am {0} | Jogado por último em {0}
Not played yet | لم تُلعب بعد | Aún sin jugar | Pas encore jouée | Noch nicht gespielt | Ainda não jogada
Mods, packs and shaders | المودات والحزم والشيدرات | Mods, paquetes y shaders | Mods, packs et shaders | Mods, Pakete und Shader | Mods, pacotes e shaders
Instance settings | إعدادات النسخة | Ajustes de la instancia | Paramètres de l'instance | Instanz-Einstellungen | Configurações da instância
Back | رجوع | Atrás | Retour | Zurück | Voltar
Forward | للأمام | Adelante | Suivant | Vor | Avançar
Drop to add | أفلت للإضافة | Suelta para añadir | Déposez pour ajouter | Zum Hinzufügen ablegen | Solte para adicionar
Store | المتجر | Tienda | Boutique | Shop | Loja
All | الكل | Todo | Tout | Alle | Tudo
Hats | قبعات | Gorros | Chapeaux | Hüte | Chapéus
Face | الوجه | Cara | Visage | Gesicht | Rosto
Auras | هالات | Auras | Auras | Auren | Auras
Pets | رفاق | Mascotas | Compagnons | Begleiter | Mascotes
Take off | خلع | Quitarse | Retirer | Ausziehen | Tirar
Search the store | ابحث في المتجر | Buscar en la tienda | Rechercher dans la boutique | Shop durchsuchen | Buscar na loja
Nothing here with that name. | لا يوجد شيء بهذا الاسم. | No hay nada con ese nombre. | Rien ici avec ce nom. | Hier gibt es nichts mit diesem Namen. | Não há nada com esse nome.
Use your emotes in the game | استخدم حركاتك في اللعبة | Usa tus gestos en el juego | Utilisez vos emotes en jeu | Nutze deine Emotes im Spiel | Use seus emotes no jogo
Playing now | يلعب الآن | Jugando ahora | Joue maintenant | Spielt gerade | Jogando agora
Add account | إضافة حساب | Añadir cuenta | Ajouter un compte | Konto hinzufügen | Adicionar conta
Add or switch account | إضافة حساب أو تبديله | Añadir o cambiar de cuenta | Ajouter ou changer de compte | Konto hinzufügen oder wechseln | Adicionar ou trocar de conta
Switch account | تبديل الحساب | Cambiar de cuenta | Changer de compte | Konto wechseln | Trocar de conta
Open the store | افتح المتجر | Abrir la tienda | Ouvrir la boutique | Shop öffnen | Abrir a loja
Memory | الذاكرة | Memoria | Mémoire | Arbeitsspeicher | Memória
Recommended for this computer: {0} | الموصى به لهذا الكمبيوتر: {0} | Recomendado para este equipo: {0} | Recommandé pour cet ordinateur : {0} | Empfohlen für diesen Computer: {0} | Recomendado para este computador: {0}
Use recommended | استخدم الموصى به | Usar lo recomendado | Utiliser la valeur conseillée | Empfehlung nutzen | Usar o recomendado
Window size | حجم النافذة | Tamaño de la ventana | Taille de la fenêtre | Fenstergröße | Tamanho da janela
How big the game window opens | حجم نافذة اللعبة عند فتحها | El tamaño con que se abre el juego | La taille de la fenêtre du jeu | Wie groß das Spielfenster aufgeht | O tamanho com que o jogo abre
Let Minecraft decide | دع ماينكرافت يقرر | Que decida Minecraft | Laisser Minecraft choisir | Minecraft entscheidet | Deixar o Minecraft decidir
Fullscreen | ملء الشاشة | Pantalla completa | Plein écran | Vollbild | Tela cheia
Starts with the next Play | يبدأ مع اللعب القادم | Empieza en el próximo Jugar | S'applique au prochain Jouer | Gilt ab dem nächsten Spielen | Vale a partir do próximo Jogar
Don't change | بدون تغيير | No cambiar | Ne pas changer | Nicht ändern | Não mudar
Downloads at once | التنزيلات في وقت واحد | Descargas a la vez | Téléchargements simultanés | Gleichzeitige Downloads | Downloads ao mesmo tempo
Fewer can help on slow internet | العدد الأقل يساعد مع الإنترنت البطيء | Menos ayuda si internet va lento | Moins peut aider si la connexion est lente | Weniger hilft bei langsamem Internet | Menos ajuda com internet lenta
Fix problems | إصلاح المشاكل | Arreglar problemas | Résoudre les problèmes | Probleme beheben | Resolver problemas
Mod health | سلامة المودات | Estado de los mods | État des mods | Mod-Zustand | Saúde dos mods
Finds damaged, missing and wrong-version mods. You can undo a repair. | يجد المودات التالفة والمفقودة وذات الإصدار الخاطئ. يمكنك التراجع عن الإصلاح. | Encuentra mods dañados, perdidos o de otra versión. Puedes deshacer la reparación. | Trouve les mods abîmés, manquants ou d'une autre version. La réparation peut être annulée. | Findet beschädigte, fehlende und unpassende Mods. Eine Reparatur lässt sich rückgängig machen. | Encontra mods danificados, ausentes ou de outra versão. Dá para desfazer o reparo.
Check and repair | فحص وإصلاح | Revisar y reparar | Vérifier et réparer | Prüfen und reparieren | Verificar e reparar
Undo last repair | التراجع عن آخر إصلاح | Deshacer la última reparación | Annuler la dernière réparation | Letzte Reparatur rückgängig machen | Desfazer o último reparo
All mods look fine | كل المودات سليمة | Todos los mods están bien | Tous les mods vont bien | Alle Mods sind in Ordnung | Todos os mods estão bem
Report | تقرير | Informe | Rapport | Bericht | Relatório
Show report | عرض التقرير | Ver informe | Afficher le rapport | Bericht anzeigen | Ver relatório
Unfinished downloads | تنزيلات غير مكتملة | Descargas incompletas | Téléchargements inachevés | Unfertige Downloads | Downloads incompletos
Clear | مسح | Borrar | Effacer | Löschen | Limpar
Reset settings | إعادة ضبط الإعدادات | Restablecer ajustes | Réinitialiser les paramètres | Einstellungen zurücksetzen | Redefinir configurações
Reset | إعادة ضبط | Restablecer | Réinitialiser | Zurücksetzen | Redefinir
Make an FPS instance | إنشاء نسخة FPS | Crear instancia de FPS | Créer une instance FPS | FPS-Instanz erstellen | Criar instância de FPS
Make an FPS instance? | إنشاء نسخة FPS؟ | ¿Crear instancia de FPS? | Créer une instance FPS ? | FPS-Instanz erstellen? | Criar instância de FPS?
Jump back in | عد إلى اللعب | Vuelve a jugar | Reprendre | Weiterspielen | Volte a jogar
Built in and ready | مدمج وجاهز | Incluido y listo | Intégré et prêt | Eingebaut und bereit | Incluído e pronto
Space Mods need a Fabric instance on Minecraft 26.3 or 26.4 | تحتاج Space Mods إلى نسخة Fabric على ماينكرافت 26.3 أو 26.4 | Space Mods necesita una instancia de Fabric en Minecraft 26.3 o 26.4 | Space Mods demande une instance Fabric sur Minecraft 26.3 ou 26.4 | Space Mods braucht eine Fabric-Instanz auf Minecraft 26.3 oder 26.4 | Space Mods precisa de uma instância Fabric no Minecraft 26.3 ou 26.4
FPS Boost, Space Mods, looks and your own online world in one client. | تعزيز FPS وSpace Mods والمظاهر وعالمك على الإنترنت في برنامج واحد. | FPS Boost, Space Mods, estilos y tu propio mundo en línea en un solo cliente. | FPS Boost, Space Mods, styles et ton propre monde en ligne dans un seul client. | FPS Boost, Space Mods, Looks und deine eigene Online-Welt in einem Client. | FPS Boost, Space Mods, visuais e seu próprio mundo online em um só cliente.
Minecraft {0}, ready to go | ماينكرافت {0} جاهز | Minecraft {0}, listo para jugar | Minecraft {0}, prêt à jouer | Minecraft {0}, startbereit | Minecraft {0}, pronto para jogar
Minecraft is running | ماينكرافت قيد التشغيل | Minecraft está en marcha | Minecraft est en cours | Minecraft läuft | Minecraft está em execução
Sodium and more | Sodium والمزيد | Sodium y más | Sodium et plus | Sodium und mehr | Sodium e mais
Keystrokes | الأزرار المضغوطة | Teclas pulsadas | Touches pressées | Tastenanzeige | Teclas pressionadas
Click counter | عداد النقرات | Contador de clics | Compteur de clics | Klickzähler | Contador de cliques
Coordinates | الإحداثيات | Coordenadas | Coordonnées | Koordinaten | Coordenadas
Armor status | حالة الدرع | Estado de la armadura | État de l'armure | Rüstungszustand | Estado da armadura
Look closer | انظر عن قرب | Mira de cerca | Regarder de près | Näher ansehen | Veja de perto
Hats, wings, pets | قبعات وأجنحة وحيوانات | Sombreros, alas, mascotas | Chapeaux, ailes, animaux | Hüte, Flügel, Tiere | Chapéus, asas, pets
How do you want to start? | كيف تريد أن تبدأ؟ | ¿Cómo quieres empezar? | Comment veux-tu commencer ? | Wie möchtest du anfangen? | Como você quer começar?
Custom | مخصص | Personalizada | Personnalisée | Eigene | Personalizada
Pick any version, with Space Client or plain. | اختر أي إصدار، مع Space Client أو بدونه. | Elige cualquier versión, con Space Client o sin nada. | Choisis une version, avec Space Client ou sans rien. | Jede Version, mit Space Client oder pur. | Escolha qualquer versão, com Space Client ou pura.
From a launcher | من مشغّل آخر | Desde un launcher | Depuis un launcher | Aus einem Launcher | De um launcher
Bring your profiles with you. | أحضر ملفاتك الشخصية معك. | Trae tus perfiles contigo. | Apporte tes profils avec toi. | Bring deine Profile mit. | Traga seus perfis com você.
From a file | من ملف | Desde un archivo | Depuis un fichier | Aus einer Datei | De um arquivo
Open a saved profile or modpack. | افتح ملفًا محفوظًا أو حزمة مودات. | Abre un perfil guardado o un modpack. | Ouvre un profil enregistré ou un modpack. | Öffne ein gespeichertes Profil oder Modpack. | Abra um perfil salvo ou um modpack.
Nothing found here yet | لم يُعثر على شيء بعد | Aún no se encontró nada | Rien trouvé pour l'instant | Noch nichts gefunden | Nada encontrado ainda
What should be in it? | ماذا تريد أن يكون فيها؟ | ¿Qué debe incluir? | Que doit-elle contenir ? | Was soll drin sein? | O que deve ter nela?
Performance mods, voice chat and visuals, ready to go. | مودات الأداء والدردشة الصوتية والمؤثرات البصرية جاهزة. | Mods de rendimiento, chat de voz y efectos visuales, listos. | Mods de performance, chat vocal et visuels, prêts. | Leistungs-Mods, Sprachchat und schönere Grafik, startklar. | Mods de desempenho, chat de voz e visuais, prontos.
Performance | الأداء | Rendimiento | Performance | Leistung | Desempenho
Higher FPS and less stutter | FPS أعلى وتقطيع أقل | Más FPS y menos tirones | Plus de FPS et moins de saccades | Mehr FPS und weniger Ruckler | Mais FPS e menos travadas
Shader support | دعم الشيدرز | Shaders | Shaders | Shader | Shaders
Iris, so shader packs work | Iris لتعمل حزم الشيدرز | Iris, para que funcionen los shaders | Iris, pour que les shaders marchent | Iris, damit Shader funktionieren | Iris, para os shaders funcionarem
HUD & zoom | الواجهة والتقريب | HUD y zoom | HUD et zoom | HUD und Zoom | HUD e zoom
Food info, zoom, tidy F3 screen | معلومات الطعام والتقريب وشاشة F3 مرتبة | Info de comida, zoom y pantalla F3 ordenada | Infos nourriture, zoom, écran F3 rangé | Essensinfos, Zoom, aufgeräumter F3-Bildschirm | Info de comida, zoom e tela F3 organizada
Voice chat | الدردشة الصوتية | Chat de voz | Chat vocal | Sprachchat | Chat de voz
Talk on servers that support it | تحدّث في الخوادم التي تدعمها | Habla en servidores que lo permitan | Parle sur les serveurs compatibles | Sprich auf Servern, die das können | Fale em servidores compatíveis
Online worlds | عوالم على الإنترنت | Mundos en línea | Mondes en ligne | Online-Welten | Mundos online
Open your own world to friends with e4mc, free | افتح عالمك لأصدقائك مع e4mc مجانًا | Abre tu mundo a tus amigos con e4mc, gratis | Ouvre ton monde à tes amis avec e4mc, gratuit | Öffne deine Welt für Freunde mit e4mc, kostenlos | Abra seu mundo para amigos com e4mc, grátis
Visuals | المؤثرات البصرية | Efectos visuales | Visuels | Schönere Grafik | Visuais
Shader support, moving lights, 3D skins, better animations. Leave it out for the most FPS | دعم الشيدرز وأضواء متحركة وسكنات ثلاثية الأبعاد وحركات أفضل. اتركها للحصول على أعلى FPS | Shaders, luces móviles, skins 3D y mejores animaciones. Quítalo para tener más FPS | Shaders, lumières mobiles, skins 3D et meilleures animations. Laisse-le de côté pour un maximum de FPS | Shader, bewegliches Licht, 3D-Skins, bessere Animationen. Weglassen für die meisten FPS | Shaders, luzes móveis, skins 3D e animações melhores. Deixe de fora para ter mais FPS
Minecraft as it is, without any mods. | ماينكرافت كما هي، بدون مودات. | Minecraft tal cual, sin mods. | Minecraft tel quel, sans mods. | Minecraft pur, ohne Mods. | Minecraft como é, sem mods.
Another loader | محمّل آخر | Otro cargador | Un autre chargeur | Anderer Loader | Outro carregador
Pick Forge, NeoForge, Quilt or Fabric yourself. | اختر Forge أو NeoForge أو Quilt أو Fabric بنفسك. | Elige tú Forge, NeoForge, Quilt o Fabric. | Choisis toi-même Forge, NeoForge, Quilt ou Fabric. | Wähle Forge, NeoForge, Quilt oder Fabric selbst. | Escolha você mesmo Forge, NeoForge, Quilt ou Fabric.
Copy this instance | نسخ هذه النسخة | Copiar esta instancia | Copier cette instance | Diese Instanz kopieren | Copiar esta instância
Make a copy | إنشاء نسخة | Hacer una copia | Faire une copie | Kopie erstellen | Fazer uma cópia
Makes a second one with the same mods, packs, settings and worlds. What you change in one stays out of the other. | ينشئ نسخة ثانية بنفس المودات والحزم والإعدادات والعوالم. ما تغيّره في واحدة لا يؤثر في الأخرى. | Crea otra con los mismos mods, paquetes, ajustes y mundos. Lo que cambies en una no afecta a la otra. | En crée une deuxième avec les mêmes mods, packs, réglages et mondes. Changer l'une ne change pas l'autre. | Erstellt eine zweite mit denselben Mods, Paketen, Einstellungen und Welten. Änderungen in einer betreffen die andere nicht. | Cria outra com os mesmos mods, pacotes, ajustes e mundos. O que mudar em uma não muda a outra.
Check for updates | البحث عن تحديثات | Buscar actualizaciones | Chercher des mises à jour | Nach Updates suchen | Procurar atualizações
Everything is up to date. | كل شيء محدّث. | Todo está al día. | Tout est à jour. | Alles ist aktuell. | Tudo está atualizado.
{0} updates | {0} تحديثات | {0} actualizaciones | {0} mises à jour | {0} Updates | {0} atualizações
Your instance stays on Minecraft {0}. Only these files change. | تبقى نسختك على ماينكرافت {0}. تتغير هذه الملفات فقط. | Tu instancia sigue en Minecraft {0}. Solo cambian estos archivos. | Ton instance reste sur Minecraft {0}. Seuls ces fichiers changent. | Deine Instanz bleibt bei Minecraft {0}. Nur diese Dateien ändern sich. | Sua instância continua no Minecraft {0}. Só estes arquivos mudam.
Not now | ليس الآن | Ahora no | Pas maintenant | Nicht jetzt | Agora não
Update all | تحديث الكل | Actualizar todo | Tout mettre à jour | Alle aktualisieren | Atualizar tudo
Played for {0} min | مدة اللعب {0} دقيقة | Jugado {0} min | Joué {0} min | {0} Min. gespielt | Jogado por {0} min
Played for {0} h {1} min | مدة اللعب {0} ساعة و{1} دقيقة | Jugado {0} h {1} min | Joué {0} h {1} min | {0} Std. {1} Min. gespielt | Jogado por {0} h {1} min
From Lunar, only the mods you added yourself can come along. Lunar's own mods stay in Lunar. | من Lunar تنتقل فقط المودات التي أضفتها بنفسك. مودات Lunar الخاصة تبقى فيه. | De Lunar solo pueden venir los mods que añadiste tú. Los propios de Lunar se quedan allí. | De Lunar, seuls les mods que tu as ajoutés peuvent venir. Ceux de Lunar y restent. | Aus Lunar kommen nur die Mods mit, die du selbst hinzugefügt hast. Lunars eigene bleiben dort. | Do Lunar só podem vir os mods que você adicionou. Os próprios do Lunar ficam lá.
`;
let LANG = 'en', EXACT = new Map(), LIKE = [];
function setLang(want) {
  const auto = (navigator.languages || [navigator.language || 'en']).map(l => String(l).slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en'; LANG = LANGS[want] ? want : auto; EXACT = new Map(); LIKE = [];
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr'; const col = Object.keys(LANGS).indexOf(LANG); if (!col) return;
  for (const l of WORDS.trim().split('\n')) { const p = l.split(' | '); if (!p[0].includes('{0}')) EXACT.set(p[0], p[col]); else LIKE.push([new RegExp('^' + p[0].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$'), p[col]]); }
  LIKE.sort((a, b) => b[0].source.length - a[0].source.length); // the most exact pattern first
}
function tr(s) {
  if (LANG === 'en' || typeof s !== 'string') return s; const t = s.trim(); if (!t) return s; let r = EXACT.get(t);
  if (r === undefined) for (const [re, to] of LIKE) { const m = re.exec(t); if (m) { r = to.replace(/\{(\d)\}/g, (_, k) => m[+k + 1]); break; } }
  return r === undefined ? s : s.replace(t, () => r);
}
if (typeof module !== 'undefined') module.exports = { LANGS, WORDS, setLang, tr };
