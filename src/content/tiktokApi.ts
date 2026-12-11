import type { Locale } from '@/i18n/config'
import { site } from './site'

/**
 * « TikTok API » disclosure read by TikTok app review + Content Posting audit
 * for the « Khufu Studio » developer app (7717683668718618642, todo cmxibei3):
 * privacy section only, anchored at #tiktok-api.
 *
 * Same shape as youtubeApi.ts: kept out of the 10 page dictionaries so the
 * whole disclosure stays reviewable in one place. Paragraphs use the policy
 * `[label](url)` link syntax, rendered by <PolicyBlocks>. Facts mirror
 * hq/docs/tools/tiktok-publishing.md §2 (scopes, token lifetimes).
 */

export const tiktokAnchor = 'tiktok-api'

export const tiktokLinks = {
  privacy: 'https://www.tiktok.com/legal/privacy-policy',
} as const

type TiktokCopy = {
  heading: string
  privacy: string[]
}

const { privacy } = tiktokLinks
const email = site.email
// OAuth scope identifiers are TikTok's own names: never translated.
const scopes = 'user.info.basic, user.info.profile, user.info.stats, video.list, video.upload, video.publish'

export const tiktokApiCopy: Record<Locale, TiktokCopy> = {
  en: {
    heading: 'TikTok API',
    privacy: [
      `Khufu Studio is Khufu's internal studio tool. It uses TikTok Login Kit and the TikTok APIs to connect TikTok brand accounts owned by Khufu, so that Khufu can publish its own videos to them. It is not offered to the public. TikTok processes data according to the [TikTok Privacy Policy](${privacy}).`,
      `Permissions requested: ${scopes}.`,
      'What we access: the account’s open_id, display name, username and avatar; its follower, like and video counts; and, for the account’s own videos, their view, like, comment and share counts.',
      'How we use it: only to file the connected account under the right Khufu brand, to upload and publish the studio’s own videos to that account, and to show that account its own statistics. TikTok data is never sold, never shared with third parties and never used for advertising.',
      'Storage and retention: the access token is valid for 24 hours and the refresh token for up to 365 days. Both are stored encrypted on Khufu’s server.',
      `How to revoke access: the account owner can revoke Khufu Studio’s access at any time in the TikTok app under Settings > Security > Manage app permissions, or by emailing [${email}](mailto:${email}).`,
      `Deletion: tokens and all TikTok data we hold for an account are deleted when its connection is removed. To request removal, email [${email}](mailto:${email}).`,
    ],
  },
  fr: {
    heading: 'API TikTok',
    privacy: [
      `Khufu Studio est l’outil de studio interne de Khufu. Il utilise TikTok Login Kit et les API TikTok pour connecter des comptes TikTok de marque appartenant à Khufu, afin que Khufu y publie ses propres vidéos. Il n’est pas proposé au public. TikTok traite les données conformément à sa [Politique de confidentialité](${privacy}).`,
      `Autorisations demandées : ${scopes}.`,
      'Données consultées : l’open_id, le nom affiché, le nom d’utilisateur et l’avatar du compte ; ses nombres d’abonnés, de j’aime et de vidéos ; et, pour les propres vidéos du compte, leurs nombres de vues, de j’aime, de commentaires et de partages.',
      'Utilisation : uniquement pour rattacher le compte connecté à la bonne marque Khufu, téléverser et publier sur ce compte les propres vidéos du studio, et afficher à ce compte ses propres statistiques. Les données TikTok ne sont jamais vendues, jamais partagées avec des tiers et jamais utilisées à des fins publicitaires.',
      'Conservation : le jeton d’accès est valable 24 heures et le jeton de rafraîchissement jusqu’à 365 jours. Les deux sont stockés chiffrés sur le serveur de Khufu.',
      `Révoquer l’accès : le titulaire du compte peut révoquer à tout moment l’accès de Khufu Studio dans l’application TikTok, sous Paramètres > Sécurité > Gérer les autorisations des applications, ou en écrivant à [${email}](mailto:${email}).`,
      `Suppression : les jetons et toutes les données TikTok que nous détenons pour un compte sont supprimés lorsque sa connexion est retirée. Pour la demander, écrivez à [${email}](mailto:${email}).`,
    ],
  },
  es: {
    heading: 'API de TikTok',
    privacy: [
      `Khufu Studio es la herramienta de estudio interna de Khufu. Utiliza TikTok Login Kit y las API de TikTok para conectar cuentas de marca de TikTok propiedad de Khufu, de modo que Khufu publique en ellas sus propios vídeos. No se ofrece al público. TikTok trata los datos conforme a su [Política de Privacidad](${privacy}).`,
      `Permisos solicitados: ${scopes}.`,
      'Qué datos consultamos: el open_id, el nombre visible, el nombre de usuario y el avatar de la cuenta; sus números de seguidores, me gusta y vídeos; y, para los propios vídeos de la cuenta, sus números de visualizaciones, me gusta, comentarios y compartidos.',
      'Cómo los usamos: solo para asignar la cuenta conectada a la marca de Khufu correcta, subir y publicar en esa cuenta los propios vídeos del estudio y mostrar a esa cuenta sus propias estadísticas. Los datos de TikTok nunca se venden, nunca se comparten con terceros y nunca se usan con fines publicitarios.',
      'Almacenamiento y conservación: el token de acceso es válido 24 horas y el token de actualización hasta 365 días. Ambos se guardan cifrados en el servidor de Khufu.',
      `Cómo revocar el acceso: el titular de la cuenta puede revocar en cualquier momento el acceso de Khufu Studio en la app de TikTok, en Ajustes > Seguridad > Administrar permisos de apps, o escribiendo a [${email}](mailto:${email}).`,
      `Eliminación: los tokens y todos los datos de TikTok que guardamos de una cuenta se eliminan cuando se retira su conexión. Para solicitarlo, escribe a [${email}](mailto:${email}).`,
    ],
  },
  de: {
    heading: 'TikTok-API',
    privacy: [
      `Khufu Studio ist das interne Studio-Tool von Khufu. Es nutzt TikTok Login Kit und die TikTok-APIs, um TikTok-Markenkonten zu verbinden, die Khufu gehören, damit Khufu dort seine eigenen Videos veröffentlichen kann. Es wird der Öffentlichkeit nicht angeboten. TikTok verarbeitet Daten gemäß seiner [Datenschutzerklärung](${privacy}).`,
      `Angeforderte Berechtigungen: ${scopes}.`,
      'Welche Daten wir abrufen: open_id, Anzeigename, Benutzername und Avatar des Kontos; seine Follower-, Like- und Videoanzahl; und für die eigenen Videos des Kontos deren Aufrufe, Likes, Kommentare und Shares.',
      'Wofür wir sie nutzen: ausschließlich, um das verbundene Konto der richtigen Khufu-Marke zuzuordnen, die eigenen Videos des Studios auf dieses Konto hochzuladen und zu veröffentlichen und diesem Konto seine eigenen Statistiken anzuzeigen. TikTok-Daten werden niemals verkauft, niemals an Dritte weitergegeben und niemals für Werbung verwendet.',
      'Speicherung und Aufbewahrung: Das Zugriffstoken ist 24 Stunden gültig, das Aktualisierungstoken bis zu 365 Tage. Beide werden verschlüsselt auf dem Server von Khufu gespeichert.',
      `Zugriff widerrufen: Der Kontoinhaber kann den Zugriff von Khufu Studio jederzeit in der TikTok-App unter Einstellungen > Sicherheit > App-Berechtigungen verwalten widerrufen oder per E-Mail an [${email}](mailto:${email}).`,
      `Löschung: Tokens und alle TikTok-Daten, die wir zu einem Konto speichern, werden gelöscht, sobald seine Verbindung entfernt wird. Anfragen bitte an [${email}](mailto:${email}).`,
    ],
  },
  it: {
    heading: 'API di TikTok',
    privacy: [
      `Khufu Studio è lo strumento di studio interno di Khufu. Utilizza TikTok Login Kit e le API di TikTok per collegare account TikTok di brand di proprietà di Khufu, così che Khufu possa pubblicarvi i propri video. Non è offerto al pubblico. TikTok tratta i dati secondo la sua [Informativa sulla privacy](${privacy}).`,
      `Autorizzazioni richieste: ${scopes}.`,
      'Quali dati consultiamo: open_id, nome visualizzato, nome utente e avatar dell’account; il numero di follower, Mi piace e video; e, per i video dell’account stesso, il numero di visualizzazioni, Mi piace, commenti e condivisioni.',
      'Come li usiamo: solo per associare l’account collegato al brand Khufu corretto, caricare e pubblicare su quell’account i video dello studio e mostrare a quell’account le sue statistiche. I dati di TikTok non vengono mai venduti, mai condivisi con terzi e mai usati a fini pubblicitari.',
      'Conservazione: il token di accesso è valido 24 ore e il token di aggiornamento fino a 365 giorni. Entrambi sono conservati cifrati sul server di Khufu.',
      `Come revocare l’accesso: il titolare dell’account può revocare in qualsiasi momento l’accesso di Khufu Studio nell’app TikTok, in Impostazioni > Sicurezza > Gestisci autorizzazioni app, oppure scrivendo a [${email}](mailto:${email}).`,
      `Cancellazione: i token e tutti i dati TikTok che conserviamo per un account vengono eliminati quando il collegamento viene rimosso. Per richiederlo, scrivi a [${email}](mailto:${email}).`,
    ],
  },
  pt: {
    heading: 'API do TikTok',
    privacy: [
      `O Khufu Studio é a ferramenta de estúdio interna da Khufu. Utiliza o TikTok Login Kit e as API do TikTok para ligar contas de marca do TikTok pertencentes à Khufu, para que a Khufu publique nelas os seus próprios vídeos. Não é disponibilizado ao público. O TikTok trata os dados de acordo com a sua [Política de Privacidade](${privacy}).`,
      `Permissões pedidas: ${scopes}.`,
      'Que dados acedemos: o open_id, o nome de apresentação, o nome de utilizador e o avatar da conta; os seus números de seguidores, gostos e vídeos; e, para os próprios vídeos da conta, os seus números de visualizações, gostos, comentários e partilhas.',
      'Como os usamos: apenas para associar a conta ligada à marca Khufu certa, carregar e publicar nessa conta os próprios vídeos do estúdio e mostrar a essa conta as suas próprias estatísticas. Os dados do TikTok nunca são vendidos, nunca são partilhados com terceiros e nunca são usados para publicidade.',
      'Armazenamento e conservação: o token de acesso é válido durante 24 horas e o token de atualização até 365 dias. Ambos são guardados cifrados no servidor da Khufu.',
      `Como revogar o acesso: o titular da conta pode revogar a qualquer momento o acesso do Khufu Studio na app TikTok, em Definições > Segurança > Gerir permissões de apps, ou escrevendo para [${email}](mailto:${email}).`,
      `Eliminação: os tokens e todos os dados do TikTok que guardamos de uma conta são eliminados quando a sua ligação é removida. Para o pedir, escreva para [${email}](mailto:${email}).`,
    ],
  },
  nl: {
    heading: 'TikTok-API',
    privacy: [
      `Khufu Studio is de interne studiotool van Khufu. Het gebruikt TikTok Login Kit en de TikTok-API’s om TikTok-merkaccounts te koppelen die eigendom zijn van Khufu, zodat Khufu er zijn eigen video’s op kan publiceren. Het wordt niet aan het publiek aangeboden. TikTok verwerkt gegevens volgens zijn [Privacybeleid](${privacy}).`,
      `Gevraagde machtigingen: ${scopes}.`,
      'Welke gegevens we opvragen: de open_id, weergavenaam, gebruikersnaam en avatar van het account; het aantal volgers, likes en video’s; en, voor de eigen video’s van het account, het aantal weergaven, likes, reacties en shares.',
      'Waarvoor we ze gebruiken: uitsluitend om het gekoppelde account bij het juiste Khufu-merk onder te brengen, de eigen video’s van de studio naar dat account te uploaden en te publiceren, en dat account zijn eigen statistieken te tonen. TikTok-gegevens worden nooit verkocht, nooit met derden gedeeld en nooit voor advertenties gebruikt.',
      'Opslag en bewaartermijn: het toegangstoken is 24 uur geldig en het vernieuwingstoken tot 365 dagen. Beide worden versleuteld opgeslagen op de server van Khufu.',
      `Toegang intrekken: de accounthouder kan de toegang van Khufu Studio op elk moment intrekken in de TikTok-app via Instellingen > Beveiliging > App-machtigingen beheren, of door te mailen naar [${email}](mailto:${email}).`,
      `Verwijdering: tokens en alle TikTok-gegevens die we voor een account bewaren, worden verwijderd zodra de koppeling wordt verwijderd. Verzoeken kun je sturen naar [${email}](mailto:${email}).`,
    ],
  },
  ar: {
    heading: 'واجهة برمجة تطبيقات TikTok',
    privacy: [
      `Khufu Studio هو أداة الاستوديو الداخلية لدى خوفو. يستخدم TikTok Login Kit وواجهات برمجة تطبيقات TikTok لربط حسابات العلامات التجارية على TikTok المملوكة لخوفو، كي تنشر خوفو عليها مقاطع الفيديو الخاصة بها. لا تُتاح هذه الأداة للعامة. تعالج TikTok البيانات وفقًا [لسياسة الخصوصية الخاصة بها](${privacy}).`,
      `الأذونات المطلوبة: ${scopes}.`,
      'البيانات التي نصل إليها: معرّف open_id للحساب، واسمه المعروض، واسم المستخدم، والصورة الرمزية؛ وأعداد المتابعين والإعجابات ومقاطع الفيديو؛ وبالنسبة لمقاطع الفيديو الخاصة بالحساب، أعداد المشاهدات والإعجابات والتعليقات والمشاركات.',
      'كيف نستخدمها: فقط لإلحاق الحساب المرتبط بالعلامة التجارية الصحيحة لدى خوفو، ورفع مقاطع الفيديو الخاصة بالاستوديو ونشرها على ذلك الحساب، وعرض إحصاءات الحساب الخاصة به. لا تُباع بيانات TikTok أبدًا، ولا تُشارك مع أي طرف ثالث، ولا تُستخدم للإعلانات.',
      'التخزين والاحتفاظ: رمز الوصول صالح لمدة 24 ساعة، ورمز التحديث حتى 365 يومًا. يُخزَّن كلاهما مشفّرًا على خادم خوفو.',
      `كيفية إلغاء الوصول: يمكن لصاحب الحساب إلغاء وصول Khufu Studio في أي وقت من تطبيق TikTok عبر الإعدادات > الأمان > إدارة أذونات التطبيقات، أو بمراسلتنا على [${email}](mailto:${email}).`,
      `الحذف: تُحذف الرموز وجميع بيانات TikTok التي نحتفظ بها لحساب ما عند إزالة ربطه. لطلب ذلك، راسلنا على [${email}](mailto:${email}).`,
    ],
  },
  pl: {
    heading: 'API TikTok',
    privacy: [
      `Khufu Studio to wewnętrzne narzędzie studyjne Khufu. Korzysta z TikTok Login Kit i API TikTok, aby łączyć firmowe konta TikTok należące do Khufu, dzięki czemu Khufu może publikować na nich własne filmy. Nie jest udostępniane publicznie. TikTok przetwarza dane zgodnie ze swoją [Polityką prywatności](${privacy}).`,
      `Wymagane uprawnienia: ${scopes}.`,
      'Jakie dane pobieramy: open_id, nazwę wyświetlaną, nazwę użytkownika i awatar konta; liczbę obserwujących, polubień i filmów; a dla własnych filmów konta — liczbę wyświetleń, polubień, komentarzy i udostępnień.',
      'Do czego ich używamy: wyłącznie do przypisania połączonego konta do właściwej marki Khufu, przesyłania i publikowania na tym koncie własnych filmów studia oraz pokazywania temu kontu jego własnych statystyk. Dane TikTok nigdy nie są sprzedawane, nigdy nie są udostępniane osobom trzecim i nigdy nie są wykorzystywane do reklam.',
      'Przechowywanie: token dostępu jest ważny 24 godziny, a token odświeżania do 365 dni. Oba są przechowywane w postaci zaszyfrowanej na serwerze Khufu.',
      `Jak cofnąć dostęp: właściciel konta może w każdej chwili cofnąć dostęp Khufu Studio w aplikacji TikTok w Ustawieniach > Bezpieczeństwo > Zarządzaj uprawnieniami aplikacji lub pisząc na [${email}](mailto:${email}).`,
      `Usuwanie: tokeny i wszystkie dane TikTok, które przechowujemy dla konta, są usuwane po usunięciu jego połączenia. Aby o to poprosić, napisz na [${email}](mailto:${email}).`,
    ],
  },
  tr: {
    heading: 'TikTok API',
    privacy: [
      `Khufu Studio, Khufu’nun dahili stüdyo aracıdır. Khufu’nun sahip olduğu TikTok marka hesaplarını bağlamak ve Khufu’nun kendi videolarını bu hesaplarda yayınlamasını sağlamak için TikTok Login Kit ve TikTok API’lerini kullanır. Kamuya sunulmaz. TikTok, verileri kendi [Gizlilik Politikası](${privacy}) uyarınca işler.`,
      `İstenen izinler: ${scopes}.`,
      'Eriştiğimiz veriler: hesabın open_id’si, görünen adı, kullanıcı adı ve avatarı; takipçi, beğeni ve video sayıları; ve hesabın kendi videoları için görüntülenme, beğeni, yorum ve paylaşım sayıları.',
      'Nasıl kullanıyoruz: yalnızca bağlı hesabı doğru Khufu markası altında sınıflandırmak, stüdyonun kendi videolarını bu hesaba yüklemek ve yayınlamak ve bu hesaba kendi istatistiklerini göstermek için. TikTok verileri asla satılmaz, asla üçüncü taraflarla paylaşılmaz ve asla reklam amacıyla kullanılmaz.',
      'Saklama: erişim belirteci 24 saat, yenileme belirteci ise en fazla 365 gün geçerlidir. Her ikisi de Khufu’nun sunucusunda şifrelenmiş olarak saklanır.',
      `Erişimi iptal etme: hesap sahibi, Khufu Studio’nun erişimini istediği zaman TikTok uygulamasında Ayarlar > Güvenlik > Uygulama izinlerini yönet bölümünden veya [${email}](mailto:${email}) adresine yazarak iptal edebilir.`,
      `Silme: bir hesap için tuttuğumuz belirteçler ve tüm TikTok verileri, hesabın bağlantısı kaldırıldığında silinir. Talep etmek için [${email}](mailto:${email}) adresine yazın.`,
    ],
  },
}
