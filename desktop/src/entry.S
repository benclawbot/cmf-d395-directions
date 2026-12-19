/* Vela n1 payload -> D395 canvas app. No Bluetooth, firmware, or notification code. */
.syntax unified
.thumb
.cpu cortex-m4
.section .text,"ax",%progbits
.global _start
.type _start,%function
.thumb_func
_start:
  push {r4-r7,lr}
  sub sp,#36
  mov r4,r0
  ldrh r0,[r4,#0]
  cmp r0,#1
  bne .Lout
  /* Synthetic ABI minor 0xd395 gates this host-only test app before it uses the mailbox. */
  ldrh r0,[r4,#2]
  movw r1,#0xd395
  cmp r0,r1
  bne .Lout
  ldrh r0,[r4,#4]
  movw r1,#410
  cmp r0,r1
  bne .Lout
  ldrh r0,[r4,#6]
  movw r1,#502
  cmp r0,r1
  bne .Lout
  movs r5,#0
.Lnext:
  ldr.w r6,[r4,#32] /* host-only RAM mailbox, not firmware or hardware transport */
  movs r0,#0
  str r0,[sp,#8] /* offset for dynamic x */
  str r0,[sp,#12] /* stage: 0 sign; 1 more digits; 2 status */
  str r0,[sp,#16] /* count of drawable digits */
  str r0,[sp,#28] /* no-fix message */
  ldrb r0,[r6,#0]
  cmp r0,#28
  bne .Linvalid
  ldrb r0,[r6,#1]
  cmp r0,#110
  bne .Linvalid
  ldrb r0,[r6,#2]
  cmp r0,#49
  bne .Linvalid
  ldrb r0,[r6,#3]
  cmp r0,#83
  bne .Linvalid
  ldrb r0,[r6,#5] /* flags */
  tst r0,#2
  bne .Larrived
  tst r0,#1
  beq .Lidle
  tst r0,#16
  bne .Lturn
  movs r1,#1
  str r1,[sp,#28]
.Lturn:
  ldrb r7,[r6,#6] /* maneuver enum */
  cmp r7,#14
  bhs .Lunknown
  cmp r7,#12
  beq .Lsign
  cmp r7,#13
  beq .Lsign
  cmp r7,#0
  beq .Lsign
  ldrb r0,[r6,#7]
  ldrb r1,[r6,#8]
  add.w r0,r0,r1,lsl #8 /* distance in metres, little endian */
  movs r3,#10
  movs r2,#0
  add r6,sp,#20
.Ldecimal:
  udiv r1,r0,r3
  mls r0,r1,r3,r0
  strb r0,[r6,r2]
  adds r2,#1
  mov r0,r1
  cmp r0,#0
  bne .Ldecimal
  str r2,[sp,#16]
  b .Lsign
.Larrived:
  movs r7,#13
  b .Lsign
.Lidle:
  movs r7,#14
  b .Lsign
.Linvalid:
  movs r7,#15
  b .Lsign
.Lunknown:
  movs r7,#16
.Lsign:
  adr.w r6,.Lsigns
  ldrh.w r0,[r6,r7,lsl #1]
  add r6,r6,r0
.Ldraw:
  ldrh r7,[r6],#2
  cmp r7,#0
  beq .Ltexts
.Lrect:
  ldrh r0,[r6,#8]
  str r0,[sp]
  ldrh r0,[r6,#0]
  ldr r1,[sp,#8]
  adds r0,r0,r1
  ldrh r1,[r6,#2]
  ldrh r2,[r6,#4]
  ldrh r3,[r6,#6]
  adds r6,#10
  ldr.w r12,[r4,#8]
  blx r12
  subs r7,#1
  bne .Lrect
.Ltexts:
  ldrh r7,[r6],#2
  cmp r7,#0
  beq .Ldispatch
.Ltext:
  ldrh r0,[r6,#4]
  str r0,[sp]
  ldrh r0,[r6,#0]
  ldr r1,[sp,#8]
  adds r0,r0,r1
  ldrh r1,[r6,#2]
  ldrh r3,[r6,#6]
  add.w r2,r6,#8
  adds r6,r2,r3
  add.w r6,r6,#1
  bic r6,r6,#1
  ldr.w r12,[r4,#12]
  blx r12
  subs r7,#1
  bne .Ltext
.Ldispatch:
  ldr r0,[sp,#12]
  cmp r0,#2
  beq .Lpresent
  cmp r0,#3
  beq .Lstatus
  cmp r0,#1
  beq .Ldigit
  movs r0,#1
  str r0,[sp,#12]
  ldr r2,[sp,#16]
  cmp r2,#0
  beq .Lstatus
  movs r1,#48
  mul r2,r2,r1
  rsb r2,r2,#376
  lsrs r2,r2,#1
  /* minus one advance, as .Ldigit increments first */
  subs r2,#48
  str r2,[sp,#8]
.Ldigit:
  ldr r0,[sp,#8]
  adds r0,#48
  str r0,[sp,#8]
  ldr r2,[sp,#16]
  cmp r2,#0
  beq .Lunit
  subs r2,#1
  str r2,[sp,#16]
  add r6,sp,#20
  ldrb r0,[r6,r2]
  adr.w r6,.Ldigits
  ldrh.w r0,[r6,r0,lsl #1]
  add r6,r6,r0
  b .Ldraw
.Lunit:
  adr.w r6,.Lmeter
  movs r0,#3
  str r0,[sp,#12]
  b .Ldraw
.Lstatus:
  movs r0,#2
  str r0,[sp,#12]
  movs r0,#0
  str r0,[sp,#8]
  ldr r1,[sp,#28]
  cmp r1,#1
  beq .Lfix
  adr.w r6,.Lreplay
  b .Ldraw
.Lfix:
  adr.w r6,.Lnofix
  b .Ldraw
.Lpresent:
  ldr r3,[r4,#16]
  blx r3
.Lwait:
  add r0,sp,#4
  movw r1,#250
  ldr r3,[r4,#20]
  blx r3
  cmp r0,#0
  beq .Lwait
  ldrb r0,[sp,#4]
  cmp r0,#113 /* host reports a new complete turn state for this test ABI */
  bne .Lwait
  b .Lnext
.Lout:
  movs r0,#0
  add sp,#36
  pop {r4-r7,pc}
