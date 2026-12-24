/** Textos del librito. El índice y la numeración se calculan solos. */
export const BOOK = {
  title: 'Lo que no supe decirte de otra forma',
  subtitle: 'un librito de poemas',
  hint: 'ábreme',
  dedication:
    'Este librito no tiene orden.\nBúscate en el índice según cómo amanezcas,\no ábrelo en cualquier página\ny quédate con la que te toque.',
  signature: 'para Vale',
  closing:
    'Ya lo sabes.\nPero por si acaso:\nestoy aquí para ti.',
};

/** En `text`, una línea vacía separa estrofas. */
export const SECTIONS = [
  {
    name: 'según cómo amanezcas',
    note: 'No hay que leerlos en orden.\nBusca el que se parezca al día que llevas.',
    poems: [
      {
        title: 'Cuando el día pesa',
        about: 'para cuando todo sale al revés',
        text: `Hay días que vienen torcidos
desde antes de abrir los ojos,
y no hay mucho que hacer con ellos
más que dejarlos pasar.

No tienes que arreglarlo hoy.
No tienes que poder con todo.

Mañana el sol sale igual,
sin acordarse de nada,
y tú también tienes derecho
a empezar otra vez sin explicar por qué.`,
      },
      {
        title: 'Cuando ya no quedan fuerzas',
        about: 'para cuando el cansancio gana',
        text: `Descansa.
Así, sin culpa, sin pedir permiso.

Las flores también cierran de noche
y nadie las acusa de rendirse.

Lo que tengas que hacer
va a seguir ahí mañana,
y mañana vas a tener
las manos menos cansadas.`,
      },
      {
        title: 'Cuando dudas de ti',
        about: 'para cuando no te crees suficiente',
        text: `Te mides con una regla
que no usarías con nadie más.

Si te vieras un día
con los ojos con que yo te veo,
te reirías de haber dudado
de algo tan evidente.

No tienes que creerme todavía.
Solo no te creas lo otro.`,
      },
      {
        title: 'Cuando el día sale bien',
        about: 'para cuando por fin todo cuadra',
        text: `Que se te note.
Que no te dé pena la alegría.

Guarda este día en alguna parte,
de esos que se sacan después
cuando hace falta acordarse
de que también existen.

Hoy ganaste.
Aunque haya sido algo pequeño,
hoy ganaste.`,
      },
      {
        title: 'Para las noches largas',
        about: 'para cuando no llega el sueño',
        text: `Ya sé que la cabeza no se apaga
solo porque uno se lo pida.

Que las cosas de la una de la mañana
son siempre más grandes
de lo que amanecen.

Nada de lo que estés pensando ahora
va a ser tan grave después de las diez.
Duérmete. Te lo prometo.`,
      },
      {
        title: 'Cuando vuelven los recuerdos',
        about: 'para cuando llega la melancolía',
        text: `Hay canciones, olores, esquinas
que abren una puerta sin avisar,
y de pronto estás otra vez ahí,
en ese momento.

No te apures en volver.
Quédate un rato, mira bien,
saluda a quien eras.

Los recuerdos no vienen a quitarte nada.
Vienen a mostrarte
que eso también fue tuyo.`,
      },
    ],
  },
  {
    name: 'de mis días',
    note: 'Hasta aquí venía hablando de tus días.\n\nDe aquí en adelante\nte cuento un poco de los míos.',
    poems: [
      {
        title: 'Una flor de letras',
        about: 'de la que abre en la primera página',
        text: `Hice una flor con lo único
que tenía a la mano: letras.

De lejos parece un lirio.
De cerca son puntos, comas,
signos que no dicen nada.

Las otras duran lo que duran.
Esta se cierra, espera,
y vuelve a abrir cuando llegas.`,
      },
      {
        title: 'Desde que andas por aquí',
        about: 'de algo bueno que me pasó',
        text: `No sé bien cómo lo haces,
pero llegas
y el día se compone.

A veces es un mensaje.
A veces, una tontería tuya
que me dura toda la tarde.

No le busco nombre ni le pongo prisa.
Solo quería que supieras
que coincidir contigo
ha sido lo más lindo
que me ha sucedido.`,
      },
      {
        title: 'Tu nombre',
        about: 'de una palabra que se me gastó',
        text: `Se me volvió una palabra rara,
de esas que uno repite
hasta que dejan de sonar a palabra.

Aparece en la pantalla
y sin darme cuenta
ya estoy sonriendo.

Es un nombre común, dicen.
No entiendo de qué hablan.`,
      },
    ],
  },
];
