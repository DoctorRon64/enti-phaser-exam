/**
 * Tabla centralizada de nombres de eventos del juego.
 * Evita "strings mágicos" repartidos por el código.
 */

export const EVENTS = 
{
    //Se emite cuando el student está creado y listo para usarse en la escena.
    STUDENT_READY: 'student:ready',
    //Se emite cuando el student entra en la zona del NPC
    NPC_STUDENT_IN_ZONE: 'npc:enter',
    //Se emite cuando el student sale de la zona del NPC
    NPC_STUDENT_OUT_ZONE: 'npc:leave',
    //Se emite cuando el student interactua con el NPC dentro de la zona de éste
    NPC_STUDENT_INTERACT: 'npc:msg',
    //Se emite cuando el student entra en la zona de una puerta de salida abierta, activando el autoMove
    STUDENT_IN_OPENED_DOOR_ZONE: 'door:exit',
    //Se emite al morir por pinchos, activando el reset de escena 
    STUDENT_DIED: 'student:died',
    //Se activa al recibir el powerUp Dash
    STUDENT_DASH: 'student:dash',
    //Se activa al recibir el powerUp DoubleJump
    STUDENT_DOUBLE_JUMP: 'student:double_jump',
    //Se activa al perder los powerUps
    STUDENT_NO_EFFECT: 'student:no_effect',
    //Se activa la coger la llave
    STUDENT_PICKUP_KEY: 'student:pickup_key',
    //Se activa al entrar en la zona de una puerta de salida cerrada con llave, actuvando el localizador
    STUDENT_FIND_KEY: 'student:find_key'
};