// Made by tools/translate.sh from translate_mac.swift, c4cde1c7f8e43ee6f718cf0eaf184152bc775bfaae47937863084b82c832076e.
// Not for reading or changing.
#ifdef __arm64__
	.build_version macos, 14, 0	sdk_version 27, 3
	.section	__TEXT,__text,regular,pure_instructions
	.globl	_coven_swift_languages
	.p2align	2
_coven_swift_languages:
	.cfi_startproc
	b	_$s14CovenTranslate9languagesyyySPys4Int8VGXCF
	.cfi_endproc
	.globl	_$s14CovenTranslate9languagesyyySPys4Int8VGXCF
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCF:
	.cfi_startproc
	stp	x24, x23, [sp, #-64]!
	stp	x22, x21, [sp, #16]
	stp	x20, x19, [sp, #32]
	stp	x29, x30, [sp, #48]
	add	x29, sp, #48
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	.cfi_offset w23, -56
	.cfi_offset w24, -64
	mov	x19, x0
	bl	_OUTLINED_FUNCTION_15
	tbz	w0, #0, LBB1_5
	bl	_OUTLINED_FUNCTION_11
	mov	x23, sp
	bl	_OUTLINED_FUNCTION_23
Lloh0:
	adrp	x16, ___chkstk_darwin@GOTPAGE
Lloh1:
	ldr	x16, [x16, ___chkstk_darwin@GOTPAGEOFF]
	blr	x16
	bl	_OUTLINED_FUNCTION_10
	bl	_OUTLINED_FUNCTION_6
Lloh2:
	adrp	x0, l_metadata@PAGE+16
Lloh3:
	add	x0, x0, l_metadata@PAGEOFF+16
	mov	w1, #40
	bl	_OUTLINED_FUNCTION_14
	mov	x21, x0
	stp	xzr, xzr, [x0, #16]
	str	x19, [x0, #32]
	mov	x0, x20
	mov	w1, #1
	mov	x2, x22
	bl	___swift_getEnumTagSinglePayload
	cmp	w0, #1
	b.ne	LBB1_3
	mov	w19, #4096
	b	LBB1_4
LBB1_3:
	bl	_$sScP8rawValues5UInt8Vvg
	mov	w19, #4096
	bfxil	x19, x0, #0, #8
LBB1_4:
Lloh4:
	adrp	x0, l_metadata.4@PAGE+16
Lloh5:
	add	x0, x0, l_metadata.4@PAGEOFF+16
	mov	w1, #32
	bl	_OUTLINED_FUNCTION_14
	mov	x4, x0
Lloh6:
	adrp	x8, __MergedGlobals@PAGE
Lloh7:
	add	x8, x8, __MergedGlobals@PAGEOFF
	stp	x8, x21, [x0, #16]
	bl	_OUTLINED_FUNCTION_2
	bl	_swift_release
	mov	x0, x20
	bl	_$sScPSgWOh
	mov	sp, x23
LBB1_5:
	sub	sp, x29, #48
	ldp	x29, x30, [sp, #48]
	ldp	x20, x19, [sp, #32]
	ldp	x22, x21, [sp, #16]
	ldp	x24, x23, [sp], #64
	ret
	.loh AdrpAdd	Lloh2, Lloh3
	.loh AdrpAdd	Lloh6, Lloh7
	.loh AdrpAdd	Lloh4, Lloh5
	.loh AdrpLdrGot	Lloh0, Lloh1
	.cfi_endproc
	.private_extern	___swift_instantiateConcreteTypeFromMangledNameV2
	.globl	___swift_instantiateConcreteTypeFromMangledNameV2
	.weak_def_can_be_hidden	___swift_instantiateConcreteTypeFromMangledNameV2
	.p2align	2
___swift_instantiateConcreteTypeFromMangledNameV2:
	stp	x20, x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	add	x29, sp, #16
	mov	x19, x0
	ldr	x0, [x0]
	cbz	x0, LBB2_2
	tbz	w0, #0, LBB2_3
LBB2_2:
	ldr	x9, [x1]
	asr	x8, x9, #32
	add	x0, x1, w9, sxtw
	mov	x1, x8
	mov	x2, #0
	mov	x3, #0
	bl	_swift_getTypeByMangledNameInContext2
	str	x0, [x19]
LBB2_3:
	ldp	x29, x30, [sp, #16]
	ldp	x20, x19, [sp], #32
	ret
	.private_extern	___swift_storeEnumTagSinglePayload
	.globl	___swift_storeEnumTagSinglePayload
	.weak_def_can_be_hidden	___swift_storeEnumTagSinglePayload
	.p2align	2
___swift_storeEnumTagSinglePayload:
	ldur	x8, [x3, #-8]
	ldr	x4, [x8, #56]
	br	x4
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_:
	str	x3, [x22, #24]
Lloh8:
	adrp	x0, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY0_@PAGE
Lloh9:
	add	x0, x0, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY0_@PAGEOFF
	mov	x1, #0
	mov	x2, #0
	b	_swift_task_switch
	.loh AdrpAdd	Lloh8, Lloh9
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY0_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	mov	x0, #0
	bl	_$s11Translation20LanguageAvailabilityCMa
	ldr	w1, [x0, #48]
	ldrh	w2, [x0, #52]
	bl	_swift_allocObject
	mov	x20, x0
	bl	_$s11Translation20LanguageAvailabilityCACycfc
	mov	x20, x0
	str	x0, [x22, #32]
Lloh10:
	adrp	x8, _$s11Translation20LanguageAvailabilityC18supportedLanguagesSay10Foundation6LocaleV0B0VGvgTjTu@GOTPAGE
Lloh11:
	ldr	x8, [x8, _$s11Translation20LanguageAvailabilityC18supportedLanguagesSay10Foundation6LocaleV0B0VGvgTjTu@GOTPAGEOFF]
	ldp	w9, w0, [x8]
	sxtw	x9, w9
	add	x1, x9, x8
	str	x1, [sp]
	bl	_swift_task_alloc
	str	x0, [x22, #40]
Lloh12:
	adrp	x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TQ1_@PAGE
Lloh13:
	add	x8, x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TQ1_@PAGEOFF
	stp	x22, x8, [x0]
	mov	x22, x0
	ldr	x0, [sp]
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_4
	.loh AdrpAdd	Lloh12, Lloh13
	.loh AdrpLdrGot	Lloh10, Lloh11
	.cfi_endproc
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TQ1_:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	ldr	x9, [x22]
	stur	x9, [x29, #-8]
	ldp	x20, x8, [x9, #32]
	ldr	x22, [x22]
	str	x0, [x9, #48]
	mov	x0, x8
	bl	_swift_task_dealloc
	bl	_OUTLINED_FUNCTION_19
Lloh14:
	adrp	x0, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY2_@PAGE
Lloh15:
	add	x0, x0, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY2_@PAGEOFF
	mov	x1, #0
	mov	x2, #0
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_5
	.loh AdrpAdd	Lloh14, Lloh15
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY2_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #96
	stp	x28, x27, [sp, #8]
	stp	x26, x25, [sp, #24]
	stp	x24, x23, [sp, #40]
	stp	x21, x19, [sp, #56]
	stp	x29, x30, [sp, #80]
	str	x22, [sp, #72]
	add	x29, sp, #80
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	.cfi_offset w24, -56
	.cfi_offset w25, -64
	.cfi_offset w26, -72
	.cfi_offset w27, -80
	.cfi_offset w28, -88
	ldr	x23, [x22, #48]
	ldr	x21, [x23, #16]
	cbz	x21, LBB7_6
Lloh16:
	adrp	x8, __swiftEmptyArrayStorage@GOTPAGE
Lloh17:
	ldr	x8, [x8, __swiftEmptyArrayStorage@GOTPAGEOFF]
	str	x8, [sp]
	mov	x20, sp
	mov	w0, #0
	mov	x1, x21
	mov	w2, #0
	bl	_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5
	ldr	x19, [sp]
	mov	x0, #0
	bl	_$s10Foundation6LocaleV8LanguageVMa
	ldur	x8, [x0, #-8]
	ldrb	w9, [x8, #80]
	add	x10, x9, #32
	bic	x9, x10, x9
	add	x23, x23, x9
	ldr	x27, [x8, #72]
LBB7_2:
	mov	x20, x23
	bl	_$s10Foundation6LocaleV8LanguageV17minimalIdentifierSSvg
	mov	x24, x0
	mov	x25, x1
	str	x19, [sp]
	ldp	x28, x8, [x19, #16]
	add	x26, x28, #1
	cmp	x28, x8, lsr #1
	b.lo	LBB7_4
	cmp	x8, #1
	cset	w0, hi
	mov	x20, sp
	mov	x1, x26
	mov	w2, #1
	bl	_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5
	ldr	x19, [sp]
LBB7_4:
	str	x26, [x19, #16]
	add	x8, x19, x28, lsl #4
	stp	x24, x25, [x8, #32]
	add	x23, x23, x27
	subs	x21, x21, #1
	b.ne	LBB7_2
	ldr	x0, [x22, #48]
	bl	_swift_bridgeObjectRelease
	b	LBB7_7
LBB7_6:
	mov	x0, x23
	bl	_swift_bridgeObjectRelease
Lloh18:
	adrp	x19, __swiftEmptyArrayStorage@GOTPAGE
Lloh19:
	ldr	x19, [x19, __swiftEmptyArrayStorage@GOTPAGEOFF]
LBB7_7:
	ldr	x23, [x22, #24]
	mov	x20, x22
	str	x19, [x20, #16]!
Lloh20:
	adrp	x0, _$sSaySSGMd@PAGE
Lloh21:
	add	x0, x0, _$sSaySSGMd@PAGEOFF
Lloh22:
	adrp	x1, _$sSaySSGMR@PAGE
Lloh23:
	add	x1, x1, _$sSaySSGMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	mov	x21, x0
	bl	_$sSaySSGSayxGSKsWl
	mov	x3, x0
	mov	w0, #10
	mov	x1, #-2233785415175766016
	mov	x2, x21
	bl	_$sSKsSS7ElementRtzrlE6joined9separatorS2S_tF
	mov	x20, x0
	mov	x21, x1
	mov	x0, x19
	bl	_swift_bridgeObjectRelease
	mov	x0, x20
	mov	x1, x21
	bl	_$sSS11utf8CStrings15ContiguousArrayVys4Int8VGvg
	mov	x20, x0
	mov	x0, x21
	bl	_swift_bridgeObjectRelease
	add	x0, x20, #32
	blr	x23
	bl	_OUTLINED_FUNCTION_19
	ldr	x0, [x22, #8]
	ldp	x29, x30, [sp, #80]
	ldp	x21, x19, [sp, #56]
	ldp	x24, x23, [sp, #40]
	ldp	x26, x25, [sp, #24]
	ldp	x28, x27, [sp, #8]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #96
	br	x0
	.loh AdrpLdrGot	Lloh16, Lloh17
	.loh AdrpLdrGot	Lloh18, Lloh19
	.loh AdrpAdd	Lloh22, Lloh23
	.loh AdrpAdd	Lloh20, Lloh21
	.cfi_endproc
	.p2align	2
___swift_closure_destructor:
	stp	x29, x30, [sp, #-16]!
	bl	_OUTLINED_FUNCTION_21
	mov	x0, x20
	mov	w1, #40
	mov	w2, #7
	ldp	x29, x30, [sp], #16
	b	_swift_deallocObject
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TA:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	ldr	x20, [x20, #32]
Lloh24:
	adrp	x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_Tu@PAGE+4
Lloh25:
	ldr	w0, [x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_Tu@PAGEOFF+4]
	bl	_swift_task_alloc
	str	x0, [x22, #16]
Lloh26:
	adrp	x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TATQ0_@PAGE
Lloh27:
	add	x8, x8, _$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TATQ0_@PAGEOFF
	stp	x22, x8, [x0]
	mov	x22, x0
	mov	x3, x20
	ldp	x29, x30, [sp, #16]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #32
	b	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_
	.loh AdrpAdd	Lloh26, Lloh27
	.loh AdrpLdr	Lloh24, Lloh25
	.p2align	2
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TATQ0_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	bl	_OUTLINED_FUNCTION_0
	ldr	x0, [x22, #8]
	ldp	x29, x30, [sp, #16]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #32
	br	x0
	.cfi_endproc
	.private_extern	___swift_getEnumTagSinglePayload
	.globl	___swift_getEnumTagSinglePayload
	.weak_def_can_be_hidden	___swift_getEnumTagSinglePayload
	.p2align	2
___swift_getEnumTagSinglePayload:
	ldur	x8, [x2, #-8]
	ldr	x3, [x8, #48]
	br	x3
	.p2align	2
_$s14CovenTranslate8SessionsC3all_WZ:
	.cfi_startproc
	stp	x20, x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	add	x29, sp, #16
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	bl	_$s14CovenTranslate8SessionsCMa
	mov	w1, #120
	mov	w2, #15
	bl	_swift_allocObject
	mov	x19, x0
	bl	_swift_defaultActor_initialize
	mov	x0, #0
	bl	_$s11Translation0A7SessionCMa
	mov	x2, x0
Lloh28:
	adrp	x0, __swiftEmptyArrayStorage@GOTPAGE
Lloh29:
	ldr	x0, [x0, __swiftEmptyArrayStorage@GOTPAGEOFF]
Lloh30:
	adrp	x1, _$sSSN@GOTPAGE
Lloh31:
	ldr	x1, [x1, _$sSSN@GOTPAGEOFF]
Lloh32:
	adrp	x3, _$sSSSHsWP@GOTPAGE
Lloh33:
	ldr	x3, [x3, _$sSSSHsWP@GOTPAGEOFF]
	bl	_$sSD17dictionaryLiteralSDyxq_Gx_q_td_tcfC
	str	x0, [x19, #112]
	adrp	x8, _$s14CovenTranslate8SessionsC3allACvpZ@PAGE
	str	x19, [x8, _$s14CovenTranslate8SessionsC3allACvpZ@PAGEOFF]
	ldp	x29, x30, [sp, #16]
	ldp	x20, x19, [sp], #32
	ret
	.loh AdrpLdrGot	Lloh32, Lloh33
	.loh AdrpLdrGot	Lloh30, Lloh31
	.loh AdrpLdrGot	Lloh28, Lloh29
	.cfi_endproc
	.private_extern	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF
	.globl	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF
	.p2align	2
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	stp	x5, x20, [x22, #152]
	stp	x3, x4, [x22, #136]
	stp	x1, x2, [x22, #120]
	str	x0, [x22, #112]
Lloh34:
	adrp	x0, _$s10Foundation6LocaleV8LanguageVSgMd@PAGE
Lloh35:
	add	x0, x0, _$s10Foundation6LocaleV8LanguageVSgMd@PAGEOFF
Lloh36:
	adrp	x1, _$s10Foundation6LocaleV8LanguageVSgMR@PAGE
Lloh37:
	add	x1, x1, _$s10Foundation6LocaleV8LanguageVSgMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	ldur	x8, [x0, #-8]
	bl	_OUTLINED_FUNCTION_1
	str	x0, [x22, #168]
	mov	x0, #0
	bl	_$s10Foundation6LocaleV8LanguageVMa
	str	x0, [x22, #176]
	ldur	x8, [x0, #-8]
	bl	_OUTLINED_FUNCTION_1
	str	x0, [x22, #184]
Lloh38:
	adrp	x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY0_@PAGE
Lloh39:
	add	x0, x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY0_@PAGEOFF
	mov	x1, x20
	mov	x2, #0
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_5
	.loh AdrpAdd	Lloh38, Lloh39
	.loh AdrpAdd	Lloh36, Lloh37
	.loh AdrpAdd	Lloh34, Lloh35
	.p2align	2
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY0_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #128
	stp	x28, x27, [sp, #40]
	stp	x26, x25, [sp, #56]
	stp	x24, x23, [sp, #72]
	stp	x21, x19, [sp, #88]
	stp	x29, x30, [sp, #112]
	str	x22, [sp, #104]
	add	x29, sp, #112
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	.cfi_offset w24, -56
	.cfi_offset w25, -64
	.cfi_offset w26, -72
	.cfi_offset w27, -80
	.cfi_offset w28, -88
	ldp	x19, x26, [x22, #152]
	ldp	x0, x21, [x22, #136]
	ldr	x8, [x22, #128]
	stp	x8, x0, [sp, #24]
	bl	_swift_bridgeObjectRetain
	add	x20, sp, #24
	mov	w0, #32
	mov	x1, #-2233785415175766016
	bl	_$sSS6appendyySSF
	ldp	x8, x23, [sp, #24]
	stp	x8, x23, [sp, #24]
	mov	x0, x23
	bl	_swift_bridgeObjectRetain
	add	x20, sp, #24
	mov	x0, x21
	mov	x1, x19
	bl	_$sSS6appendyySSF
	mov	x0, x23
	bl	_swift_bridgeObjectRelease
	ldp	x21, x19, [sp, #24]
	stp	x21, x19, [x22, #192]
	add	x0, x26, #112
	add	x1, x22, #16
	mov	x2, #0
	bl	_OUTLINED_FUNCTION_20
	ldr	x20, [x26, #112]
	mov	x0, x20
	bl	_swift_bridgeObjectRetain
	mov	x0, x21
	mov	x1, x19
	mov	x2, x20
	bl	_$sSDyq_SgxcigSS_11Translation0A7SessionCTg5
	bl	_OUTLINED_FUNCTION_18
	cbnz	x23, LBB14_2
	ldp	x8, x20, [x22, #176]
	str	x8, [sp, #16]
	ldr	x24, [x22, #168]
	ldp	x23, x25, [x22, #144]
	ldp	x28, x27, [x22, #128]
	mov	x0, #0
	bl	_$s11Translation0A7SessionCMa
	str	x0, [sp, #8]
	mov	x0, x27
	bl	_swift_bridgeObjectRetain
	mov	x8, x20
	mov	x0, x28
	mov	x1, x27
	bl	_$s10Foundation6LocaleV8LanguageV10identifierAESS_tcfC
	mov	x0, x25
	bl	_swift_bridgeObjectRetain
	mov	x8, x24
	mov	x0, x23
	mov	x1, x25
	bl	_$s10Foundation6LocaleV8LanguageV10identifierAESS_tcfC
	mov	x0, x24
	mov	w1, #0
	mov	w2, #1
	ldr	x3, [sp, #16]
	bl	___swift_storeEnumTagSinglePayload
	mov	x0, x20
	mov	x1, x24
	ldr	x20, [sp, #8]
	bl	_$s11Translation0A7SessionC15installedSource6targetAC10Foundation6LocaleV8LanguageV_AJSgtcfC
	mov	x23, x0
LBB14_2:
	str	x23, [x22, #208]
	add	x0, x26, #112
	add	x1, x22, #40
	mov	w2, #33
	bl	_OUTLINED_FUNCTION_20
	mov	x0, x19
	bl	_swift_bridgeObjectRetain
	mov	x0, x23
	bl	_swift_retain
	add	x20, x26, #112
	mov	x1, x21
	mov	x2, x19
	bl	_$sSD8_VariantV8setValue_6forKeyyq_n_xtFSS_11Translation0F7SessionCTg5
	add	x0, x22, #40
	bl	_swift_endAccess
	mov	x0, x19
	bl	_swift_bridgeObjectRelease
	mov	x0, #0
	bl	_$s11Translation0A7SessionC8ResponseVMa
	str	x0, [x22, #216]
	ldur	x8, [x0, #-8]
	str	x8, [x22, #224]
	bl	_OUTLINED_FUNCTION_1
	mov	x20, x0
	str	x0, [x22, #232]
Lloh40:
	adrp	x8, _$s11Translation0A7SessionC9translateyAC8ResponseVSSYaKFTjTu@GOTPAGE
Lloh41:
	ldr	x8, [x8, _$s11Translation0A7SessionC9translateyAC8ResponseVSSYaKFTjTu@GOTPAGEOFF]
	ldp	w9, w0, [x8]
	sxtw	x9, w9
	add	x1, x9, x8
	str	x1, [sp, #16]
	bl	_swift_task_alloc
	mov	x8, x0
	str	x0, [x22, #240]
Lloh42:
	adrp	x9, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTQ1_@PAGE
Lloh43:
	add	x9, x9, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTQ1_@PAGEOFF
	stp	x22, x9, [x0]
	ldp	x1, x2, [x22, #112]
	mov	x0, x20
	mov	x22, x8
	mov	x20, x23
	ldr	x3, [sp, #16]
	ldp	x29, x30, [sp, #112]
	ldp	x21, x19, [sp, #88]
	ldp	x24, x23, [sp, #72]
	ldp	x26, x25, [sp, #56]
	ldp	x28, x27, [sp, #40]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #128
	br	x3
	.loh AdrpAdd	Lloh42, Lloh43
	.loh AdrpLdrGot	Lloh40, Lloh41
	.cfi_endproc
	.p2align	2
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTQ1_:
	orr	x29, x29, #0x1000000000000000
	str	x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	ldr	x19, [x22]
	stur	x19, [x29, #-8]
	ldr	x0, [x19, #240]
	ldr	x22, [x22]
	str	x20, [x19, #248]
	bl	_swift_task_dealloc
	cbz	x20, LBB15_2
	ldr	x1, [x19, #160]
Lloh44:
	adrp	x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY3_@PAGE
Lloh45:
	add	x0, x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY3_@PAGEOFF
	b	LBB15_3
LBB15_2:
	ldr	x0, [x19, #200]
	ldr	x20, [x19, #160]
	bl	_swift_bridgeObjectRelease
Lloh46:
	adrp	x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY2_@PAGE
Lloh47:
	add	x0, x0, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY2_@PAGEOFF
	mov	x1, x20
LBB15_3:
	mov	x2, #0
	ldp	x29, x30, [sp, #16]
	ldr	x19, [sp], #32
	and	x29, x29, #0xefffffffffffffff
	b	_swift_task_switch
	.loh AdrpAdd	Lloh44, Lloh45
	.loh AdrpAdd	Lloh46, Lloh47
	.p2align	2
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY2_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	str	x25, [sp, #-64]!
	stp	x24, x23, [sp, #8]
	stp	x21, x19, [sp, #24]
	stp	x29, x30, [sp, #48]
	str	x22, [sp, #40]
	add	x29, sp, #48
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	.cfi_offset w24, -56
	.cfi_offset w25, -64
	ldp	x25, x20, [x22, #224]
	ldp	x21, x19, [x22, #208]
	bl	_$s11Translation0A7SessionC8ResponseV10targetTextSSvg
	mov	x23, x0
	mov	x24, x1
	mov	x0, x21
	bl	_swift_release
	ldr	x8, [x25, #8]
	mov	x0, x20
	mov	x1, x19
	blr	x8
	mov	x0, x20
	bl	_swift_task_dealloc
	ldr	x0, [x22, #184]
	ldr	x20, [x22, #168]
	bl	_swift_task_dealloc
	mov	x0, x20
	bl	_swift_task_dealloc
	ldr	x3, [x22, #8]
	mov	w0, #1
	mov	x1, x23
	mov	x2, x24
	ldp	x29, x30, [sp, #48]
	ldp	x21, x19, [sp, #24]
	ldp	x24, x23, [sp, #8]
	ldr	x25, [sp], #64
	and	x29, x29, #0xefffffffffffffff
	br	x3
	.cfi_endproc
	.p2align	2
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY3_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #80
	str	x25, [sp, #16]
	stp	x24, x23, [sp, #24]
	stp	x21, x19, [sp, #40]
	stp	x29, x30, [sp, #64]
	str	x22, [sp, #56]
	add	x29, sp, #64
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	.cfi_offset w24, -56
	.cfi_offset w25, -64
	ldr	x0, [x22, #232]
	ldp	x19, x21, [x22, #192]
	ldr	x20, [x22, #160]
	bl	_swift_task_dealloc
	add	x0, x20, #112
	add	x1, x22, #64
	mov	w2, #33
	bl	_OUTLINED_FUNCTION_20
	ldr	x20, [x20, #112]
	mov	x0, x19
	mov	x1, x21
	bl	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	tbz	w1, #0, LBB17_2
	mov	x19, x0
	ldr	x21, [x22, #200]
	ldr	x24, [x22, #160]
	ldr	x0, [x24, #112]
	bl	_swift_isUniquelyReferenced_nonNull_native
	mov	x23, x0
	ldr	x8, [x24, #112]
	str	x8, [sp, #8]
Lloh48:
	adrp	x0, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd@PAGE
Lloh49:
	add	x0, x0, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd@PAGEOFF
Lloh50:
	adrp	x1, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR@PAGE
Lloh51:
	add	x1, x1, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	mov	x4, x0
	add	x0, x22, #88
	add	x1, x22, #104
	add	x20, sp, #8
	mov	x2, x19
	mov	x3, x23
	bl	_$ss17_NativeDictionaryV15uncheckedRemove2at8isUniquex3key_q_5valuets10_HashTableV6BucketV_SbtF
	mov	x0, x21
	bl	_swift_bridgeObjectRelease
	ldr	x0, [x22, #104]
	bl	_swift_release
	ldr	x0, [x22, #96]
	bl	_swift_bridgeObjectRelease
	ldr	x8, [sp, #8]
	str	x8, [x24, #112]
	b	LBB17_3
LBB17_2:
	ldr	x0, [x22, #200]
	bl	_swift_bridgeObjectRelease
LBB17_3:
	ldr	x19, [x22, #248]
	add	x0, x22, #64
	bl	_swift_endAccess
	mov	x0, #0
	bl	_$s11Translation0A5ErrorVMa
	mov	x20, x0
	ldur	x25, [x0, #-8]
	ldr	x8, [x25, #64]
	add	x24, x8, #15
	bl	_OUTLINED_FUNCTION_13
	mov	x21, x0
	mov	x8, x0
	bl	_$s11Translation0A5ErrorV12notInstalledACvgZ
	bl	_OUTLINED_FUNCTION_8
	mov	x23, x0
	ldr	x25, [x25, #8]
	bl	_OUTLINED_FUNCTION_9
	bl	_OUTLINED_FUNCTION_22
	ldr	x19, [x22, #248]
	tbz	w23, #0, LBB17_5
	bl	_OUTLINED_FUNCTION_17
	bl	_OUTLINED_FUNCTION_19
	mov	w20, #2
	b	LBB17_11
LBB17_5:
	bl	_OUTLINED_FUNCTION_13
	mov	x21, x0
	mov	x8, x0
	bl	_$s11Translation0A5ErrorV26unsupportedLanguagePairingACvgZ
	bl	_OUTLINED_FUNCTION_8
	mov	x23, x0
	bl	_OUTLINED_FUNCTION_9
	bl	_OUTLINED_FUNCTION_22
	ldr	x19, [x22, #248]
	tbz	w23, #0, LBB17_7
	bl	_OUTLINED_FUNCTION_17
	mov	x0, x20
	b	LBB17_9
LBB17_7:
	bl	_OUTLINED_FUNCTION_13
	mov	x21, x0
	mov	x8, x0
	bl	_$s11Translation0A5ErrorV25unsupportedSourceLanguageACvgZ
	bl	_OUTLINED_FUNCTION_8
	mov	x23, x0
	bl	_OUTLINED_FUNCTION_9
	bl	_OUTLINED_FUNCTION_22
	ldr	x21, [x22, #248]
	ldr	x19, [x22, #208]
	tbz	w23, #0, LBB17_10
	mov	x0, x21
	bl	_swift_errorRelease
	mov	x0, x19
LBB17_9:
	bl	_swift_release
	mov	w20, #3
	b	LBB17_11
LBB17_10:
	bl	_OUTLINED_FUNCTION_13
	mov	x23, x0
	mov	x8, x0
	bl	_$s11Translation0A5ErrorV25unsupportedTargetLanguageACvgZ
	mov	x0, x23
	mov	x1, x21
	bl	_$s11Translation0A5ErrorV2teoiySbAC_s0B0_ptFZ
	mov	x24, x0
	mov	x0, x21
	bl	_swift_errorRelease
	mov	x0, x19
	bl	_swift_release
	mov	x0, x23
	mov	x1, x20
	blr	x25
	mov	x0, x23
	bl	_swift_task_dealloc
	tst	w24, #0x1
	mov	w8, #3
	cinc	w20, w8, eq
LBB17_11:
	ldr	x0, [x22, #184]
	ldr	x19, [x22, #168]
	bl	_swift_task_dealloc
	mov	x0, x19
	bl	_swift_task_dealloc
	ldr	x3, [x22, #8]
	mov	x0, x20
	mov	x1, #0
	mov	x2, #-2305843009213693952
	ldp	x29, x30, [sp, #64]
	ldp	x21, x19, [sp, #40]
	ldp	x24, x23, [sp, #24]
	ldr	x25, [sp, #16]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #80
	br	x3
	.loh AdrpAdd	Lloh50, Lloh51
	.loh AdrpAdd	Lloh48, Lloh49
	.cfi_endproc
	.private_extern	_$sSDyq_SgxcigSS_11Translation0A7SessionCTg5
	.globl	_$sSDyq_SgxcigSS_11Translation0A7SessionCTg5
	.weak_def_can_be_hidden	_$sSDyq_SgxcigSS_11Translation0A7SessionCTg5
	.p2align	2
_$sSDyq_SgxcigSS_11Translation0A7SessionCTg5:
	.cfi_startproc
	ldr	x8, [x2, #16]
	cbz	x8, LBB18_3
	stp	x20, x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	add	x29, sp, #16
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	mov	x20, x2
	bl	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	tbz	w1, #0, LBB18_4
	ldr	x8, [x20, #56]
	ldr	x0, [x8, x0, lsl #3]
	bl	_swift_retain
	b	LBB18_5
LBB18_3:
	mov	x0, #0
	ret
LBB18_4:
	mov	x0, #0
LBB18_5:
	ldp	x29, x30, [sp, #16]
	ldp	x20, x19, [sp], #32
	ret
	.cfi_endproc
	.private_extern	_$s14CovenTranslate8SessionsCfD
	.globl	_$s14CovenTranslate8SessionsCfD
	.p2align	2
_$s14CovenTranslate8SessionsCfD:
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
	ldr	x0, [x20, #112]
	bl	_swift_bridgeObjectRelease
	mov	x0, x20
	bl	_swift_defaultActor_destroy
	mov	x0, x20
	ldp	x29, x30, [sp], #16
	b	_swift_defaultActor_deallocate
	.private_extern	_$s14CovenTranslate8SessionsC15unownedExecutorScevg
	.globl	_$s14CovenTranslate8SessionsC15unownedExecutorScevg
	.p2align	2
_$s14CovenTranslate8SessionsC15unownedExecutorScevg:
	mov	x0, x20
	mov	x1, #0
	ret
	.p2align	2
_$s14CovenTranslate8SessionsCScAAAScA15unownedExecutorScevgTW:
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
	bl	_$s14CovenTranslate8SessionsC15unownedExecutorScevg
	mov	x1, #0
	ldp	x29, x30, [sp], #16
	ret
	.globl	_coven_swift_translate
	.p2align	2
_coven_swift_translate:
	.cfi_startproc
	b	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtF
	.cfi_endproc
	.globl	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtF
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtF:
	.cfi_startproc
	stp	x28, x27, [sp, #-96]!
	stp	x26, x25, [sp, #16]
	stp	x24, x23, [sp, #32]
	stp	x22, x21, [sp, #48]
	stp	x20, x19, [sp, #64]
	stp	x29, x30, [sp, #80]
	add	x29, sp, #80
	sub	sp, sp, #16
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	.cfi_offset w23, -56
	.cfi_offset w24, -64
	.cfi_offset w25, -72
	.cfi_offset w26, -80
	.cfi_offset w27, -88
	.cfi_offset w28, -96
	mov	x19, x4
	mov	x20, x3
	mov	x24, x2
	mov	x22, x1
	mov	x21, x0
	bl	_OUTLINED_FUNCTION_15
	tbz	w0, #0, LBB23_5
	mov	x0, x22
	bl	_$sSS7cStringSSSPys4Int8VG_tcfC
	stur	x0, [x29, #-96]
	mov	x23, x1
	mov	x0, x24
	bl	_$sSS7cStringSSSPys4Int8VG_tcfC
	mov	x24, x0
	mov	x25, x1
	mov	x0, x20
	bl	_$sSS7cStringSSSPys4Int8VG_tcfC
	mov	x27, x0
	mov	x28, x1
	bl	_OUTLINED_FUNCTION_11
	mov	x8, sp
	stur	x8, [x29, #-88]
	bl	_OUTLINED_FUNCTION_23
Lloh52:
	adrp	x16, ___chkstk_darwin@GOTPAGE
Lloh53:
	ldr	x16, [x16, ___chkstk_darwin@GOTPAGEOFF]
	blr	x16
	bl	_OUTLINED_FUNCTION_10
	bl	_OUTLINED_FUNCTION_6
Lloh54:
	adrp	x0, l_metadata.8@PAGE+16
Lloh55:
	add	x0, x0, l_metadata.8@PAGEOFF+16
	mov	w1, #96
	bl	_OUTLINED_FUNCTION_14
	mov	x26, x0
	stp	xzr, xzr, [x0, #16]
	ldur	x8, [x29, #-96]
	stp	x8, x23, [x0, #32]
	stp	x24, x25, [x0, #48]
	stp	x27, x28, [x0, #64]
	stp	x19, x21, [x0, #80]
	mov	x0, x20
	mov	w1, #1
	mov	x2, x22
	bl	___swift_getEnumTagSinglePayload
	cmp	w0, #1
	b.ne	LBB23_3
	mov	w19, #4096
	b	LBB23_4
LBB23_3:
	bl	_$sScP8rawValues5UInt8Vvg
	mov	w19, #4096
	bfxil	x19, x0, #0, #8
LBB23_4:
Lloh56:
	adrp	x0, l_metadata.12@PAGE+16
Lloh57:
	add	x0, x0, l_metadata.12@PAGEOFF+16
	mov	w1, #32
	bl	_OUTLINED_FUNCTION_14
	mov	x4, x0
Lloh58:
	adrp	x8, __MergedGlobals@PAGE+16
Lloh59:
	add	x8, x8, __MergedGlobals@PAGEOFF+16
	stp	x8, x26, [x0, #16]
	bl	_OUTLINED_FUNCTION_2
	bl	_swift_release
	mov	x0, x20
	bl	_$sScPSgWOh
	ldur	x8, [x29, #-88]
	mov	sp, x8
LBB23_5:
	sub	sp, x29, #80
	ldp	x29, x30, [sp, #80]
	ldp	x20, x19, [sp, #64]
	ldp	x22, x21, [sp, #48]
	ldp	x24, x23, [sp, #32]
	ldp	x26, x25, [sp, #16]
	ldp	x28, x27, [sp], #96
	ret
	.loh AdrpAdd	Lloh54, Lloh55
	.loh AdrpAdd	Lloh58, Lloh59
	.loh AdrpAdd	Lloh56, Lloh57
	.loh AdrpLdrGot	Lloh52, Lloh53
	.cfi_endproc
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_:
	ldr	q0, [sp]
	ldr	x8, [sp, #16]
	str	x8, [x22, #72]
	stur	q0, [x22, #56]
	stp	x6, x7, [x22, #40]
	stp	x4, x5, [x22, #24]
	str	x3, [x22, #16]
Lloh60:
	adrp	x0, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY0_@PAGE
Lloh61:
	add	x0, x0, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY0_@PAGEOFF
	mov	x1, #0
	mov	x2, #0
	add	sp, sp, #32
	b	_swift_task_switch
	.loh AdrpAdd	Lloh60, Lloh61
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY0_:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
Lloh62:
	adrp	x8, _$s14CovenTranslate8SessionsC3all_Wz@PAGE
Lloh63:
	ldr	x8, [x8, _$s14CovenTranslate8SessionsC3all_Wz@PAGEOFF]
	cmn	x8, #1
	b.eq	LBB25_2
Lloh64:
	adrp	x0, _$s14CovenTranslate8SessionsC3all_Wz@PAGE
Lloh65:
	add	x0, x0, _$s14CovenTranslate8SessionsC3all_Wz@PAGEOFF
Lloh66:
	adrp	x1, _$s14CovenTranslate8SessionsC3all_WZ@PAGE
Lloh67:
	add	x1, x1, _$s14CovenTranslate8SessionsC3all_WZ@PAGEOFF
	bl	_swift_once
LBB25_2:
Lloh68:
	adrp	x8, _$s14CovenTranslate8SessionsC3allACvpZ@PAGE
Lloh69:
	ldr	x20, [x8, _$s14CovenTranslate8SessionsC3allACvpZ@PAGEOFF]
Lloh70:
	adrp	x8, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu@PAGE+4
Lloh71:
	ldr	w0, [x8, _$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu@PAGEOFF+4]
	bl	_swift_task_alloc
	str	x0, [x22, #80]
Lloh72:
	adrp	x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TQ1_@PAGE
Lloh73:
	add	x8, x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TQ1_@PAGEOFF
	stp	x22, x8, [x0]
	ldp	x4, x5, [x22, #48]
	ldp	x2, x3, [x22, #32]
	ldp	x8, x1, [x22, #16]
	mov	x22, x0
	mov	x0, x8
	ldp	x29, x30, [sp, #16]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #32
	b	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF
	.loh AdrpLdr	Lloh62, Lloh63
	.loh AdrpAdd	Lloh66, Lloh67
	.loh AdrpAdd	Lloh64, Lloh65
	.loh AdrpAdd	Lloh72, Lloh73
	.loh AdrpLdr	Lloh70, Lloh71
	.loh AdrpAdrp	Lloh68, Lloh70
	.loh AdrpLdr	Lloh68, Lloh69
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TQ1_:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	ldr	x9, [x22]
	stur	x9, [x29, #-8]
	ldr	x8, [x9, #80]
	ldr	x22, [x22]
	str	w0, [x9, #104]
	stp	x1, x2, [x9, #88]
	mov	x0, x8
	bl	_swift_task_dealloc
Lloh74:
	adrp	x0, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY2_@PAGE
Lloh75:
	add	x0, x0, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY2_@PAGEOFF
	mov	x1, #0
	mov	x2, #0
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_5
	.loh AdrpAdd	Lloh74, Lloh75
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY2_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #64
	stp	x24, x23, [sp, #8]
	stp	x21, x19, [sp, #24]
	stp	x29, x30, [sp, #48]
	str	x22, [sp, #40]
	add	x29, sp, #48
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	.cfi_offset w24, -56
	ldp	x0, x20, [x22, #88]
	ldr	w19, [x22, #104]
	ldp	x24, x21, [x22, #64]
	mov	x1, x20
	bl	_$sSS11utf8CStrings15ContiguousArrayVys4Int8VGvg
	bl	_OUTLINED_FUNCTION_18
	add	x2, x23, #32
	mov	x0, x21
	mov	x1, x19
	blr	x24
	mov	x0, x23
	bl	_swift_release
	ldr	x0, [x22, #8]
	ldp	x29, x30, [sp, #48]
	ldp	x21, x19, [sp, #24]
	ldp	x24, x23, [sp, #8]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #64
	br	x0
	.cfi_endproc
	.private_extern	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5
	.globl	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5
	.weak_definition	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #48
	str	x19, [sp, #16]
	stp	x29, x30, [sp, #32]
	str	x22, [sp, #24]
	add	x29, sp, #32
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	mov	x20, x2
	mov	x19, x0
	ldp	w8, w0, [x1]
	sxtw	x8, w8
	add	x1, x8, x1
	str	x1, [sp, #8]
	bl	_swift_task_alloc
	mov	x8, x0
	str	x0, [x22, #16]
Lloh76:
	adrp	x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TQ0_@PAGE
Lloh77:
	add	x9, x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TQ0_@PAGEOFF
	stp	x22, x9, [x0]
	mov	x0, x19
	mov	x22, x8
	ldp	x1, x19, [sp, #8]
	ldp	x29, x30, [sp, #32]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #48
	br	x1
	.loh AdrpAdd	Lloh76, Lloh77
	.cfi_endproc
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TQ0_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	bl	_OUTLINED_FUNCTION_0
	ldr	x0, [x22, #8]
	mov	x20, #0
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_4
	.cfi_endproc
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	str	x23, [sp, #-48]!
	stp	x21, x19, [sp, #8]
	stp	x29, x30, [sp, #32]
	str	x22, [sp, #24]
	add	x29, sp, #32
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	bl	_OUTLINED_FUNCTION_7
	mov	x8, x0
	str	x0, [x22, #16]
Lloh78:
	adrp	x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TATQ0_@PAGE
Lloh79:
	add	x9, x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TATQ0_@PAGEOFF
	bl	_OUTLINED_FUNCTION_12
	ldp	x29, x30, [sp, #32]
	b	_OUTLINED_FUNCTION_16
	.loh AdrpAdd	Lloh78, Lloh79
	.cfi_endproc
	.private_extern	_$sScPSgWOh
	.globl	_$sScPSgWOh
	.weak_def_can_be_hidden	_$sScPSgWOh
	.p2align	2
_$sScPSgWOh:
	stp	x20, x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	add	x29, sp, #16
	mov	x19, x0
Lloh80:
	adrp	x0, _$sScPSgMd@PAGE
Lloh81:
	add	x0, x0, _$sScPSgMd@PAGEOFF
Lloh82:
	adrp	x1, _$sScPSgMR@PAGE
Lloh83:
	add	x1, x1, _$sScPSgMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	mov	x1, x0
	ldur	x8, [x0, #-8]
	ldr	x8, [x8, #8]
	mov	x0, x19
	blr	x8
	mov	x0, x19
	ldp	x29, x30, [sp, #16]
	ldp	x20, x19, [sp], #32
	ret
	.loh AdrpAdd	Lloh82, Lloh83
	.loh AdrpAdd	Lloh80, Lloh81
	.p2align	2
___swift_closure_destructor.7:
	stp	x29, x30, [sp, #-16]!
	bl	_OUTLINED_FUNCTION_21
	ldr	x0, [x20, #40]
	bl	_swift_bridgeObjectRelease
	ldr	x0, [x20, #56]
	bl	_swift_bridgeObjectRelease
	ldr	x0, [x20, #72]
	bl	_swift_bridgeObjectRelease
	mov	x0, x20
	mov	w1, #96
	mov	w2, #7
	ldp	x29, x30, [sp], #16
	b	_swift_deallocObject
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TA:
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #112
	str	x25, [sp, #16]
	stp	x24, x23, [sp, #24]
	stp	x21, x19, [sp, #40]
	stp	x29, x30, [sp, #64]
	str	x22, [sp, #56]
	add	x29, sp, #64
	ldp	x19, x21, [x20, #32]
	ldp	x23, x24, [x20, #48]
	ldr	x25, [x20, #64]
	ldur	q0, [x20, #72]
	str	q0, [sp]
	ldr	x20, [x20, #88]
Lloh84:
	adrp	x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_Tu@PAGE+4
Lloh85:
	ldr	w0, [x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_Tu@PAGEOFF+4]
	bl	_swift_task_alloc
	str	x0, [x22, #16]
Lloh86:
	adrp	x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TATQ0_@PAGE
Lloh87:
	add	x8, x8, _$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TATQ0_@PAGEOFF
	stp	x22, x8, [x0]
	str	x20, [x29, #32]
	ldr	q0, [sp]
	str	q0, [x29, #16]
	mov	x22, x0
	mov	x3, x19
	mov	x4, x21
	mov	x5, x23
	mov	x6, x24
	mov	x7, x25
	ldp	x29, x30, [sp, #64]
	ldp	x21, x19, [sp, #40]
	ldp	x24, x23, [sp, #24]
	ldr	x25, [sp, #16]
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #80
	b	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_
	.loh AdrpAdd	Lloh86, Lloh87
	.loh AdrpLdr	Lloh84, Lloh85
	.p2align	2
___swift_closure_destructor.11:
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
	ldr	x0, [x20, #24]
	bl	_swift_release
	mov	x0, x20
	mov	w1, #32
	mov	w2, #7
	ldp	x29, x30, [sp], #16
	b	_swift_deallocObject
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	str	x23, [sp, #-48]!
	stp	x21, x19, [sp, #8]
	stp	x29, x30, [sp, #32]
	str	x22, [sp, #24]
	add	x29, sp, #32
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -32
	.cfi_offset w21, -40
	.cfi_offset w23, -48
	bl	_OUTLINED_FUNCTION_7
	mov	x8, x0
	str	x0, [x22, #16]
Lloh88:
	adrp	x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13TQ0_@PAGE
Lloh89:
	add	x9, x9, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13TQ0_@PAGEOFF
	bl	_OUTLINED_FUNCTION_12
	ldp	x29, x30, [sp, #32]
	b	_OUTLINED_FUNCTION_16
	.loh AdrpAdd	Lloh88, Lloh89
	.cfi_endproc
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13TQ0_:
	.cfi_startproc
	orr	x29, x29, #0x1000000000000000
	sub	sp, sp, #32
	stp	x29, x30, [sp, #16]
	bl	_OUTLINED_FUNCTION_3
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	bl	_OUTLINED_FUNCTION_0
	ldr	x0, [x22, #8]
	ldp	x29, x30, [sp, #16]
	b	_OUTLINED_FUNCTION_4
	.cfi_endproc
	.private_extern	_$s14CovenTranslate8SessionsCMa
	.globl	_$s14CovenTranslate8SessionsCMa
	.p2align	2
_$s14CovenTranslate8SessionsCMa:
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
Lloh90:
	adrp	x0, _$s14CovenTranslate8SessionsCMf@PAGE+24
Lloh91:
	add	x0, x0, _$s14CovenTranslate8SessionsCMf@PAGEOFF+24
	bl	_objc_opt_self
	mov	x1, #0
	ldp	x29, x30, [sp], #16
	ret
	.loh AdrpAdd	Lloh90, Lloh91
	.private_extern	_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5
	.globl	_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5
	.weak_def_can_be_hidden	_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5
	.p2align	2
_$ss15ContiguousArrayV16_createNewBuffer14bufferIsUnique15minimumCapacity13growForAppendySb_SiSbtFSS_Tg5:
	.cfi_startproc
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	ldr	x3, [x20]
	bl	_$ss22_ContiguousArrayBufferV20_consumeAndCreateNew14bufferIsUnique15minimumCapacity13growForAppendAByxGSb_SiSbtFSS_Tg5
	str	x0, [x20]
	ldp	x29, x30, [sp], #16
	ret
	.cfi_endproc
	.private_extern	_$ss22_ContiguousArrayBufferV20_consumeAndCreateNew14bufferIsUnique15minimumCapacity13growForAppendAByxGSb_SiSbtFSS_Tg5
	.globl	_$ss22_ContiguousArrayBufferV20_consumeAndCreateNew14bufferIsUnique15minimumCapacity13growForAppendAByxGSb_SiSbtFSS_Tg5
	.weak_def_can_be_hidden	_$ss22_ContiguousArrayBufferV20_consumeAndCreateNew14bufferIsUnique15minimumCapacity13growForAppendAByxGSb_SiSbtFSS_Tg5
	.p2align	2
_$ss22_ContiguousArrayBufferV20_consumeAndCreateNew14bufferIsUnique15minimumCapacity13growForAppendAByxGSb_SiSbtFSS_Tg5:
	.cfi_startproc
	stp	x22, x21, [sp, #-48]!
	stp	x20, x19, [sp, #16]
	stp	x29, x30, [sp, #32]
	add	x29, sp, #32
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	mov	x19, x3
	mov	x20, x0
	tbz	w2, #0, LBB39_4
	ldr	x9, [x19, #24]
	lsr	x8, x9, #1
	cmp	x8, x1
	b.ge	LBB39_5
	mov	x10, #4611686018427387904
	cmn	x8, x10
	b.mi	LBB39_17
	and	x8, x9, #0xfffffffffffffffe
	cmp	x8, x1
	csel	x8, x8, x1, gt
	b	LBB39_5
LBB39_4:
	mov	x8, x1
LBB39_5:
	ldr	x21, [x19, #16]
	cmp	x8, x21
	csel	x8, x8, x21, gt
	cbz	x8, LBB39_9
	lsl	x9, x8, #4
	adds	x22, x9, #32
	cset	w9, hs
	lsr	x8, x8, #60
	cbnz	x8, LBB39_16
	tbnz	w9, #0, LBB39_16
Lloh92:
	adrp	x0, _$ss23_ContiguousArrayStorageCySSGMd@PAGE
Lloh93:
	add	x0, x0, _$ss23_ContiguousArrayStorageCySSGMd@PAGEOFF
Lloh94:
	adrp	x1, _$ss23_ContiguousArrayStorageCySSGMR@PAGE
Lloh95:
	add	x1, x1, _$ss23_ContiguousArrayStorageCySSGMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	mov	x1, x22
	mov	w2, #7
	bl	_swift_allocObject
	mov	x22, x0
	bl	_malloc_size
	sub	x8, x0, #32
	mov	w9, #16
	sdiv	x8, x8, x9
	lsl	x8, x8, #1
	stp	x21, x8, [x22, #16]
	b	LBB39_10
LBB39_9:
Lloh96:
	adrp	x22, __swiftEmptyArrayStorage@GOTPAGE
Lloh97:
	ldr	x22, [x22, __swiftEmptyArrayStorage@GOTPAGEOFF]
LBB39_10:
	add	x0, x22, #32
	add	x1, x19, #32
	tbz	w20, #0, LBB39_14
	add	x8, x1, x21, lsl #4
	cmp	x22, x19
	ccmp	x0, x8, #2, eq
	b.lo	LBB39_13
	lsl	x2, x21, #4
	bl	_memmove
LBB39_13:
	str	xzr, [x19, #16]
	b	LBB39_15
LBB39_14:
Lloh98:
	adrp	x3, _$sSSN@GOTPAGE
Lloh99:
	ldr	x3, [x3, _$sSSN@GOTPAGEOFF]
	mov	x2, x21
	bl	_swift_arrayInitWithCopy
LBB39_15:
	mov	x0, x19
	bl	_swift_release
	mov	x0, x22
	ldp	x29, x30, [sp, #32]
	ldp	x20, x19, [sp, #16]
	ldp	x22, x21, [sp], #48
	ret
LBB39_16:
	brk	#0x1
LBB39_17:
	brk	#0x1
	.loh AdrpAdd	Lloh94, Lloh95
	.loh AdrpAdd	Lloh92, Lloh93
	.loh AdrpLdrGot	Lloh96, Lloh97
	.loh AdrpLdrGot	Lloh98, Lloh99
	.cfi_endproc
	.private_extern	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	.globl	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	.weak_def_can_be_hidden	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	.p2align	2
_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5:
	.cfi_startproc
	sub	sp, sp, #128
	stp	x22, x21, [sp, #80]
	stp	x20, x19, [sp, #96]
	stp	x29, x30, [sp, #112]
	add	x29, sp, #112
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	mov	x19, x20
	mov	x21, x1
	mov	x22, x0
	ldr	x0, [x20, #40]
	add	x8, sp, #8
	bl	_$ss6HasherV5_seedABSi_tcfC
	add	x0, sp, #8
	mov	x1, x22
	mov	x2, x21
	bl	_$sSS4hash4intoys6HasherVz_tF
	add	x20, sp, #8
	bl	_$ss6HasherV9_finalizeSiyF
	mov	x2, x0
	mov	x0, x22
	mov	x1, x21
	ldp	x29, x30, [sp, #112]
	ldp	x20, x19, [sp, #96]
	ldp	x22, x21, [sp, #80]
	add	sp, sp, #128
	b	_$ss22__RawDictionaryStorageC4find_9hashValues10_HashTableV6BucketV6bucket_Sb5foundtx_SitSHRzlFSS_Tg5
	.cfi_endproc
	.private_extern	_$ss17_NativeDictionaryV7_insert2at3key5valueys10_HashTableV6BucketV_xnq_ntFSS_11Translation0J7SessionCTg5
	.globl	_$ss17_NativeDictionaryV7_insert2at3key5valueys10_HashTableV6BucketV_xnq_ntFSS_11Translation0J7SessionCTg5
	.weak_def_can_be_hidden	_$ss17_NativeDictionaryV7_insert2at3key5valueys10_HashTableV6BucketV_xnq_ntFSS_11Translation0J7SessionCTg5
	.p2align	2
_$ss17_NativeDictionaryV7_insert2at3key5valueys10_HashTableV6BucketV_xnq_ntFSS_11Translation0J7SessionCTg5:
	.cfi_startproc
	lsr	x8, x0, #6
	add	x8, x4, x8, lsl #3
	mov	w9, #1
	lsl	x9, x9, x0
	ldr	x10, [x8, #64]
	orr	x9, x10, x9
	str	x9, [x8, #64]
	ldr	x8, [x4, #48]
	add	x8, x8, x0, lsl #4
	stp	x1, x2, [x8]
	ldr	x8, [x4, #56]
	str	x3, [x8, x0, lsl #3]
	ldr	x8, [x4, #16]
	adds	x8, x8, #1
	b.vs	LBB41_2
	str	x8, [x4, #16]
	ret
LBB41_2:
	brk	#0x1
	.cfi_endproc
	.private_extern	_$ss22__RawDictionaryStorageC4find_9hashValues10_HashTableV6BucketV6bucket_Sb5foundtx_SitSHRzlFSS_Tg5
	.globl	_$ss22__RawDictionaryStorageC4find_9hashValues10_HashTableV6BucketV6bucket_Sb5foundtx_SitSHRzlFSS_Tg5
	.weak_def_can_be_hidden	_$ss22__RawDictionaryStorageC4find_9hashValues10_HashTableV6BucketV6bucket_Sb5foundtx_SitSHRzlFSS_Tg5
	.p2align	2
_$ss22__RawDictionaryStorageC4find_9hashValues10_HashTableV6BucketV6bucket_Sb5foundtx_SitSHRzlFSS_Tg5:
	.cfi_startproc
	stp	x26, x25, [sp, #-80]!
	stp	x24, x23, [sp, #16]
	stp	x22, x21, [sp, #32]
	stp	x20, x19, [sp, #48]
	stp	x29, x30, [sp, #64]
	add	x29, sp, #64
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	.cfi_offset w23, -56
	.cfi_offset w24, -64
	.cfi_offset w25, -72
	.cfi_offset w26, -80
	mov	x19, x1
	mov	x21, x0
	add	x23, x20, #64
	ldrb	w8, [x20, #32]
	mov	x9, #-1
	lsl	x8, x9, x8
	mvn	x24, x8
	mov	w25, #1
LBB42_1:
	and	x22, x2, x24
	lsr	x8, x22, #6
	ldr	x8, [x23, x8, lsl #3]
	lsl	x9, x25, x22
	ands	x26, x9, x8
	b.eq	LBB42_5
	ldr	x8, [x20, #48]
	add	x8, x8, x22, lsl #4
	ldp	x0, x1, [x8]
	cmp	x0, x21
	ccmp	x1, x19, #0, eq
	b.eq	LBB42_5
	mov	x2, x21
	mov	x3, x19
	mov	w4, #0
	bl	_$ss27_stringCompareWithSmolCheck__9expectingSbs11_StringGutsV_ADs01_G16ComparisonResultOtF
	tbnz	w0, #0, LBB42_5
	add	x2, x22, #1
	b	LBB42_1
LBB42_5:
	cmp	x26, #0
	cset	w1, ne
	mov	x0, x22
	ldp	x29, x30, [sp, #64]
	ldp	x20, x19, [sp, #48]
	ldp	x22, x21, [sp, #32]
	ldp	x24, x23, [sp, #16]
	ldp	x26, x25, [sp], #80
	ret
	.cfi_endproc
	.private_extern	_$sSD8_VariantV8setValue_6forKeyyq_n_xtFSS_11Translation0F7SessionCTg5
	.globl	_$sSD8_VariantV8setValue_6forKeyyq_n_xtFSS_11Translation0F7SessionCTg5
	.weak_def_can_be_hidden	_$sSD8_VariantV8setValue_6forKeyyq_n_xtFSS_11Translation0F7SessionCTg5
	.p2align	2
_$sSD8_VariantV8setValue_6forKeyyq_n_xtFSS_11Translation0F7SessionCTg5:
	.cfi_startproc
	sub	sp, sp, #112
	stp	x28, x27, [sp, #16]
	stp	x26, x25, [sp, #32]
	stp	x24, x23, [sp, #48]
	stp	x22, x21, [sp, #64]
	stp	x20, x19, [sp, #80]
	stp	x29, x30, [sp, #96]
	add	x29, sp, #96
	.cfi_def_cfa w29, 16
	.cfi_offset w30, -8
	.cfi_offset w29, -16
	.cfi_offset w19, -24
	.cfi_offset w20, -32
	.cfi_offset w21, -40
	.cfi_offset w22, -48
	.cfi_offset w23, -56
	.cfi_offset w24, -64
	.cfi_offset w25, -72
	.cfi_offset w26, -80
	.cfi_offset w27, -88
	.cfi_offset w28, -96
	mov	x19, x20
	mov	x21, x2
	mov	x23, x1
	mov	x22, x0
	ldr	x0, [x20]
	bl	_swift_isUniquelyReferenced_nonNull_native
	mov	x26, x0
	ldr	x20, [x20]
	str	x20, [sp, #8]
	mov	x0, x23
	mov	x1, x21
	bl	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	ldr	x8, [x20, #16]
	mvn	w9, w1
	and	x9, x9, #0x1
	adds	x27, x8, x9
	b.vs	LBB43_8
	mov	x25, x0
	mov	x24, x1
Lloh100:
	adrp	x0, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd@PAGE
Lloh101:
	add	x0, x0, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd@PAGEOFF
Lloh102:
	adrp	x1, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR@PAGE
Lloh103:
	add	x1, x1, _$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameV2
	mov	x2, x0
	add	x20, sp, #8
	mov	x0, x26
	mov	x1, x27
	bl	_$ss17_NativeDictionaryV12ensureUnique02isD08capacityS2b_SitF
	tbz	w0, #0, LBB43_4
	ldr	x20, [sp, #8]
	mov	x0, x23
	mov	x1, x21
	bl	_$ss22__RawDictionaryStorageC4findys10_HashTableV6BucketV6bucket_Sb5foundtxSHRzlFSS_Tg5
	and	w8, w1, #0x1
	and	w9, w24, #0x1
	cmp	w9, w8
	b.ne	LBB43_9
	mov	x25, x0
LBB43_4:
	ldr	x20, [sp, #8]
	tbz	w24, #0, LBB43_6
	ldr	x8, [x20, #56]
	ldr	x0, [x8, x25, lsl #3]
	str	x22, [x8, x25, lsl #3]
	bl	_swift_release
	b	LBB43_7
LBB43_6:
	mov	x0, x25
	mov	x1, x23
	mov	x2, x21
	mov	x3, x22
	mov	x4, x20
	bl	_$ss17_NativeDictionaryV7_insert2at3key5valueys10_HashTableV6BucketV_xnq_ntFSS_11Translation0J7SessionCTg5
	mov	x0, x21
	bl	_swift_bridgeObjectRetain
LBB43_7:
	str	x20, [x19]
	ldp	x29, x30, [sp, #96]
	ldp	x20, x19, [sp, #80]
	ldp	x22, x21, [sp, #64]
	ldp	x24, x23, [sp, #48]
	ldp	x26, x25, [sp, #32]
	ldp	x28, x27, [sp, #16]
	add	sp, sp, #112
	ret
LBB43_8:
	brk	#0x1
LBB43_9:
Lloh104:
	adrp	x0, _$sSSN@GOTPAGE
Lloh105:
	ldr	x0, [x0, _$sSSN@GOTPAGEOFF]
	bl	_$ss53KEY_TYPE_OF_DICTIONARY_VIOLATES_HASHABLE_REQUIREMENTSys5NeverOypXpF
	brk	#0x1
	.loh AdrpAdd	Lloh102, Lloh103
	.loh AdrpAdd	Lloh100, Lloh101
	.loh AdrpLdrGot	Lloh104, Lloh105
	.cfi_endproc
	.private_extern	_$sSaySSGSayxGSKsWl
	.globl	_$sSaySSGSayxGSKsWl
	.weak_def_can_be_hidden	_$sSaySSGSayxGSKsWl
	.p2align	2
_$sSaySSGSayxGSKsWl:
Lloh106:
	adrp	x8, _$sSaySSGSayxGSKsWL@PAGE
Lloh107:
	ldr	x0, [x8, _$sSaySSGSayxGSKsWL@PAGEOFF]
	cbz	x0, LBB44_2
	ret
LBB44_2:
	stp	x29, x30, [sp, #-16]!
	mov	x29, sp
Lloh108:
	adrp	x0, _$sSaySSGMd@PAGE
Lloh109:
	add	x0, x0, _$sSaySSGMd@PAGEOFF
Lloh110:
	adrp	x1, _$sSaySSGMR@PAGE
Lloh111:
	add	x1, x1, _$sSaySSGMR@PAGEOFF
	bl	___swift_instantiateConcreteTypeFromMangledNameAbstractV2
	mov	x1, x0
Lloh112:
	adrp	x0, _$sSayxGSKsMc@GOTPAGE
Lloh113:
	ldr	x0, [x0, _$sSayxGSKsMc@GOTPAGEOFF]
	bl	_swift_getWitnessTable
Lloh114:
	adrp	x8, _$sSaySSGSayxGSKsWL@PAGE
Lloh115:
	add	x8, x8, _$sSaySSGSayxGSKsWL@PAGEOFF
	stlr	x0, [x8]
	ldp	x29, x30, [sp], #16
	ret
	.loh AdrpLdr	Lloh106, Lloh107
	.loh AdrpAdd	Lloh114, Lloh115
	.loh AdrpLdrGot	Lloh112, Lloh113
	.loh AdrpAdd	Lloh110, Lloh111
	.loh AdrpAdd	Lloh108, Lloh109
	.private_extern	___swift_instantiateConcreteTypeFromMangledNameAbstractV2
	.globl	___swift_instantiateConcreteTypeFromMangledNameAbstractV2
	.weak_def_can_be_hidden	___swift_instantiateConcreteTypeFromMangledNameAbstractV2
	.p2align	2
___swift_instantiateConcreteTypeFromMangledNameAbstractV2:
	ldr	x8, [x0]
	cbnz	x8, LBB45_2
	stp	x20, x19, [sp, #-32]!
	stp	x29, x30, [sp, #16]
	add	x29, sp, #16
	mov	x19, x0
	ldr	x8, [x1]
	asr	x2, x8, #32
	add	x1, x1, w8, sxtw
	mov	w0, #255
	mov	x3, #0
	mov	x4, #0
	bl	_swift_getTypeByMangledNameInContextInMetadataState2
	orr	x8, x0, #0x1
	str	x8, [x19]
	ldp	x29, x30, [sp, #16]
	ldp	x20, x19, [sp], #32
LBB45_2:
	and	x0, x8, #0xfffffffffffffffe
	ret
	.p2align	2
___swift_closure_destructor.3:
	b	___swift_closure_destructor.11
	.p2align	2
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TATQ0_:
	.cfi_startproc
	b	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13TQ0_
	.cfi_endproc
	.p2align	2
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TATQ0_:
	.cfi_startproc
	b	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TATQ0_
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_0:
	.cfi_startproc
	ldr	x8, [x22]
	stur	x8, [x29, #-8]
	ldr	x0, [x8, #16]
	ldr	x22, [x22]
	b	_swift_task_dealloc
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_1:
	.cfi_startproc
	ldr	x8, [x8, #64]
	add	x8, x8, #15
	and	x0, x8, #0xfffffffffffffff0
	b	_swift_task_alloc
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_2:
	.cfi_startproc
	adrp	x9, _$sytN@GOTPAGE
	ldr	x9, [x9, _$sytN@GOTPAGEOFF]
	add	x2, x9, #8
	add	x3, x8, #8
	mov	x0, x19
	mov	x1, #0
	b	_swift_task_create
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_3:
	.cfi_startproc
	str	x22, [sp, #8]
	add	x29, sp, #16
	ret
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_4:
	.cfi_startproc
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #32
	br	x0
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_5:
	and	x29, x29, #0xefffffffffffffff
	add	sp, sp, #32
	b	_swift_task_switch
	.p2align	2
_OUTLINED_FUNCTION_6:
	.cfi_startproc
	mov	x22, x0
	mov	x0, x20
	mov	w1, #1
	mov	w2, #1
	mov	x3, x22
	b	___swift_storeEnumTagSinglePayload
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_7:
	.cfi_startproc
	mov	x19, x0
	ldp	x21, x20, [x20, #16]
	adrp	x23, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu@PAGE
	add	x23, x23, _$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu@PAGEOFF
	ldr	w0, [x23, #4]
	b	_swift_task_alloc
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_8:
	.cfi_startproc
	mov	x0, x21
	mov	x1, x19
	b	_$s11Translation0A5ErrorV2teoiySbAC_s0B0_ptFZ
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_9:
	.cfi_startproc
	mov	x0, x21
	mov	x1, x20
	br	x25
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_10:
	.cfi_startproc
	mov	x9, sp
	sub	x20, x9, x8
	mov	sp, x20
	mov	x0, #0
	b	_$sScPMa
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_11:
	.cfi_startproc
	adrp	x0, _$sScPSgMd@PAGE
	add	x0, x0, _$sScPSgMd@PAGEOFF
	adrp	x1, _$sScPSgMR@PAGE
	add	x1, x1, _$sScPSgMR@PAGEOFF
	b	___swift_instantiateConcreteTypeFromMangledNameV2
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_12:
	.cfi_startproc
	stp	x22, x9, [x0]
	ldrsw	x9, [x23]
	add	x3, x9, x23
	mov	x0, x19
	mov	x22, x8
	mov	x1, x21
	mov	x2, x20
	ret
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_13:
	.cfi_startproc
	and	x0, x24, #0xfffffffffffffff0
	b	_swift_task_alloc
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_14:
	.cfi_startproc
	mov	w2, #7
	b	_swift_allocObject
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_15:
	.cfi_startproc
	mov	w0, #26
	mov	x1, #0
	mov	x2, #0
	b	_$ss26_stdlib_isOSVersionAtLeastyBi1_Bw_BwBwtF
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_16:
	.cfi_startproc
	ldp	x21, x19, [sp, #8]
	ldr	x23, [sp], #48
	and	x29, x29, #0xefffffffffffffff
	br	x3
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_17:
	.cfi_startproc
	ldr	x20, [x22, #208]
	mov	x0, x19
	b	_swift_errorRelease
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_18:
	.cfi_startproc
	mov	x23, x0
	mov	x0, x20
	b	_swift_bridgeObjectRelease
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_19:
	.cfi_startproc
	mov	x0, x20
	b	_swift_release
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_20:
	.cfi_startproc
	mov	x3, #0
	b	_swift_beginAccess
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_21:
	mov	x29, sp
	ldr	x0, [x20, #16]
	b	_swift_unknownObjectRelease
	.p2align	2
_OUTLINED_FUNCTION_22:
	.cfi_startproc
	mov	x0, x21
	b	_swift_task_dealloc
	.cfi_endproc
	.p2align	2
_OUTLINED_FUNCTION_23:
	.cfi_startproc
	ldur	x8, [x0, #-8]
	ldr	x9, [x8, #64]
	add	x8, x9, #15
	and	x8, x8, #0xfffffffffffffff0
	ret
	.cfi_endproc
	.private_extern	"_symbolic ScPSg"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic ScPSg"
	.weak_definition	"_symbolic ScPSg"
	.p2align	1, 0x0
"_symbolic ScPSg":
	.ascii	"ScPSg"
	.byte	0
	.private_extern	_$sScPSgMd
	.section	__DATA,__data
	.globl	_$sScPSgMd
	.weak_definition	_$sScPSgMd
	.p2align	3, 0x0
_$sScPSgMd:
	.space	8
	.private_extern	_$sScPSgMR
	.section	__TEXT,__const
	.globl	_$sScPSgMR
	.weak_definition	_$sScPSgMR
	.p2align	3, 0x0
_$sScPSgMR:
	.long	"_symbolic ScPSg"-_$sScPSgMR
	.long	5
	.p2align	3, 0x0
_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_Tu:
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_-_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_Tu
	.long	64
	.private_extern	"_symbolic ScA_pSg"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic ScA_pSg"
	.weak_definition	"_symbolic ScA_pSg"
	.p2align	1, 0x0
"_symbolic ScA_pSg":
	.ascii	"ScA_pSg"
	.byte	0
	.private_extern	"_symbolic SPy_____GIetCy_ s4Int8V"
	.globl	"_symbolic SPy_____GIetCy_ s4Int8V"
	.weak_definition	"_symbolic SPy_____GIetCy_ s4Int8V"
	.p2align	1, 0x0
"_symbolic SPy_____GIetCy_ s4Int8V":
	.ascii	"SPy"
	.byte	2
Ltmp0:
	.long	_$ss4Int8VMn@GOT-Ltmp0
	.ascii	"GIetCy_"
	.byte	0
	.section	__TEXT,__swift5_capture
	.p2align	2, 0x0
l__swift5_reflection_descriptor:
	.long	2
	.long	0
	.long	0
	.long	"_symbolic ScA_pSg"-l__swift5_reflection_descriptor-12
	.long	"_symbolic SPy_____GIetCy_ s4Int8V"-l__swift5_reflection_descriptor-16
	.section	__DATA,__const
	.p2align	3, 0x0
l_metadata:
	.quad	___swift_closure_destructor
	.quad	0
	.quad	1024
	.long	16
	.space	4
	.quad	l__swift5_reflection_descriptor
	.private_extern	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu
	.section	__TEXT,__const
	.globl	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu
	.weak_definition	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu
	.p2align	3, 0x0
_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu:
	.long	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5-_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5Tu
	.long	32
	.private_extern	"_symbolic ytIegHr_"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic ytIegHr_"
	.weak_definition	"_symbolic ytIegHr_"
	.p2align	1, 0x0
"_symbolic ytIegHr_":
	.ascii	"ytIegHr_"
	.byte	0
	.section	__TEXT,__swift5_capture
	.p2align	2, 0x0
l__swift5_reflection_descriptor.2:
	.long	1
	.long	0
	.long	0
	.long	"_symbolic ytIegHr_"-l__swift5_reflection_descriptor.2-12
	.section	__DATA,__const
	.p2align	3, 0x0
l_metadata.4:
	.quad	___swift_closure_destructor.3
	.quad	0
	.quad	1024
	.long	16
	.space	4
	.quad	l__swift5_reflection_descriptor.2
	.section	__TEXT,__const
	.p2align	3, 0x0
_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_Tu:
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_-_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_Tu
	.long	112
	.private_extern	"_symbolic SS"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic SS"
	.weak_definition	"_symbolic SS"
	.p2align	1, 0x0
"_symbolic SS":
	.space	2,83
	.byte	0
	.private_extern	"_symbolic __________SPy_____GIetCyyy_ s5Int64V s5Int32V s4Int8V"
	.globl	"_symbolic __________SPy_____GIetCyyy_ s5Int64V s5Int32V s4Int8V"
	.weak_definition	"_symbolic __________SPy_____GIetCyyy_ s5Int64V s5Int32V s4Int8V"
	.p2align	1, 0x0
"_symbolic __________SPy_____GIetCyyy_ s5Int64V s5Int32V s4Int8V":
	.byte	2
Ltmp1:
	.long	_$ss5Int64VMn@GOT-Ltmp1
	.byte	2
Ltmp2:
	.long	_$ss5Int32VMn@GOT-Ltmp2
	.ascii	"SPy"
	.byte	2
Ltmp3:
	.long	_$ss4Int8VMn@GOT-Ltmp3
	.ascii	"GIetCyyy_"
	.byte	0
	.private_extern	"_symbolic _____ s5Int64V"
	.globl	"_symbolic _____ s5Int64V"
	.weak_definition	"_symbolic _____ s5Int64V"
	.p2align	1, 0x0
"_symbolic _____ s5Int64V":
	.byte	2
Ltmp4:
	.long	_$ss5Int64VMn@GOT-Ltmp4
	.byte	0
	.section	__TEXT,__swift5_capture
	.p2align	2, 0x0
l__swift5_reflection_descriptor.6:
	.long	6
	.long	0
	.long	0
	.long	"_symbolic ScA_pSg"-l__swift5_reflection_descriptor.6-12
	.long	"_symbolic SS"-l__swift5_reflection_descriptor.6-16
	.long	"_symbolic SS"-l__swift5_reflection_descriptor.6-20
	.long	"_symbolic SS"-l__swift5_reflection_descriptor.6-24
	.long	"_symbolic __________SPy_____GIetCyyy_ s5Int64V s5Int32V s4Int8V"-l__swift5_reflection_descriptor.6-28
	.long	"_symbolic _____ s5Int64V"-l__swift5_reflection_descriptor.6-32
	.section	__DATA,__const
	.p2align	3, 0x0
l_metadata.8:
	.quad	___swift_closure_destructor.7
	.quad	0
	.quad	1024
	.long	16
	.space	4
	.quad	l__swift5_reflection_descriptor.6
	.section	__TEXT,__swift5_capture
	.p2align	2, 0x0
l__swift5_reflection_descriptor.10:
	.long	1
	.long	0
	.long	0
	.long	"_symbolic ytIegHr_"-l__swift5_reflection_descriptor.10-12
	.section	__DATA,__const
	.p2align	3, 0x0
l_metadata.12:
	.quad	___swift_closure_destructor.11
	.quad	0
	.quad	1024
	.long	16
	.space	4
	.quad	l__swift5_reflection_descriptor.10
	.private_extern	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvpWvd
	.section	__TEXT,__const
	.globl	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvpWvd
	.p2align	3, 0x0
_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvpWvd:
	.quad	112
	.private_extern	_$s14CovenTranslate8SessionsCMm
	.section	__DATA,__data
	.globl	_$s14CovenTranslate8SessionsCMm
	.p2align	3, 0x0
_$s14CovenTranslate8SessionsCMm:
	.quad	_OBJC_METACLASS_$__TtCs12_SwiftObject
	.quad	_OBJC_METACLASS_$__TtCs12_SwiftObject
	.quad	__objc_empty_cache
	.quad	0
	.quad	__METACLASS_DATA__TtC14CovenTranslate8Sessions
	.section	__TEXT,__objc_classname,cstring_literals
	.p2align	4, 0x0
l_.str.29._TtC14CovenTranslate8Sessions:
	.asciz	"_TtC14CovenTranslate8Sessions"
	.section	__DATA,__objc_const
	.p2align	3, 0x0
__METACLASS_DATA__TtC14CovenTranslate8Sessions:
	.long	1153
	.long	40
	.long	40
	.long	0
	.quad	0
	.quad	l_.str.29._TtC14CovenTranslate8Sessions
	.quad	0
	.quad	0
	.quad	0
	.quad	0
	.quad	0
	.section	__TEXT,__objc_methname,cstring_literals
l_.str.13.$defaultActor:
	.asciz	"$defaultActor"
	.section	__TEXT,__objc_methtype,cstring_literals
l_.str.0.:
	.space	1
	.section	__TEXT,__objc_methname,cstring_literals
l_.str.4.made:
	.asciz	"made"
	.section	__DATA,__objc_const
	.p2align	3, 0x0
__IVARS__TtC14CovenTranslate8Sessions:
	.long	32
	.long	2
	.quad	0
	.quad	l_.str.13.$defaultActor
	.quad	l_.str.0.
	.long	4
	.long	96
	.quad	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvpWvd
	.quad	l_.str.4.made
	.quad	l_.str.0.
	.long	3
	.long	8
	.p2align	3, 0x0
__DATA__TtC14CovenTranslate8Sessions:
	.long	1152
	.long	16
	.long	120
	.long	0
	.quad	0
	.quad	l_.str.29._TtC14CovenTranslate8Sessions
	.quad	0
	.quad	0
	.quad	__IVARS__TtC14CovenTranslate8Sessions
	.quad	0
	.quad	0
	.section	__TEXT,__const
l_.str.14.CovenTranslate:
	.asciz	"CovenTranslate"
	.private_extern	_$s14CovenTranslateMXM
	.section	__TEXT,__constg_swiftt
	.globl	_$s14CovenTranslateMXM
	.weak_definition	_$s14CovenTranslateMXM
	.p2align	2, 0x0
_$s14CovenTranslateMXM:
	.long	0
	.long	0
	.long	l_.str.14.CovenTranslate-_$s14CovenTranslateMXM-8
	.section	__TEXT,__const
l_.str.8.Sessions:
	.asciz	"Sessions"
	.private_extern	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu
	.globl	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu
	.p2align	3, 0x0
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu:
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF-_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu
	.long	256
	.private_extern	_$s14CovenTranslate8SessionsCMn
	.section	__TEXT,__constg_swiftt
	.globl	_$s14CovenTranslate8SessionsCMn
	.p2align	2, 0x0
_$s14CovenTranslate8SessionsCMn:
	.long	2172649552
	.long	_$s14CovenTranslateMXM-_$s14CovenTranslate8SessionsCMn-4
	.long	l_.str.8.Sessions-_$s14CovenTranslate8SessionsCMn-8
	.long	_$s14CovenTranslate8SessionsCMa-_$s14CovenTranslate8SessionsCMn-12
	.long	_$s14CovenTranslate8SessionsCMF-_$s14CovenTranslate8SessionsCMn-16
	.long	0
	.long	3
	.long	17
	.long	7
	.long	2
	.long	10
	.long	12
	.long	5
	.long	18
	.long	0
	.long	19
	.long	0
	.long	20
	.long	0
	.long	80
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu-_$s14CovenTranslate8SessionsCMn-80
	.long	1
	.long	0
	.section	__DATA,__data
	.p2align	3, 0x0
_$s14CovenTranslate8SessionsCMf:
	.quad	0
	.quad	_$s14CovenTranslate8SessionsCfD
	.quad	_$sBoWV
	.quad	_$s14CovenTranslate8SessionsCMm
	.quad	_OBJC_CLASS_$__TtCs12_SwiftObject
	.quad	__objc_empty_cache
	.quad	0
	.quad	__DATA__TtC14CovenTranslate8Sessions+2
	.long	2
	.long	0
	.long	120
	.short	15
	.short	0
	.long	160
	.long	24
	.quad	_$s14CovenTranslate8SessionsCMn
	.quad	0
	.quad	16
	.quad	112
	.quad	_swift_deletedMethodError
	.quad	_swift_deletedMethodError
	.quad	_swift_deletedMethodError
	.quad	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTu
	.quad	_swift_deletedMethodError
	.private_extern	"_symbolic _____ 14CovenTranslate8SessionsC"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic _____ 14CovenTranslate8SessionsC"
	.weak_definition	"_symbolic _____ 14CovenTranslate8SessionsC"
	.p2align	1, 0x0
"_symbolic _____ 14CovenTranslate8SessionsC":
	.byte	1
	.long	_$s14CovenTranslate8SessionsCMn-"_symbolic _____ 14CovenTranslate8SessionsC"-1
	.byte	0
	.private_extern	"_symbolic BD"
	.globl	"_symbolic BD"
	.weak_definition	"_symbolic BD"
	.p2align	1, 0x0
"_symbolic BD":
	.ascii	"BD"
	.byte	0
	.section	__TEXT,__swift5_reflstr
l___unnamed_1:
	.asciz	"$defaultActor"
	.private_extern	"_symbolic SDySS_____G 11Translation0A7SessionC"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic SDySS_____G 11Translation0A7SessionC"
	.weak_definition	"_symbolic SDySS_____G 11Translation0A7SessionC"
	.p2align	1, 0x0
"_symbolic SDySS_____G 11Translation0A7SessionC":
	.ascii	"SDySS"
	.byte	2
Ltmp5:
	.long	_$s11Translation0A7SessionCMn@GOT-Ltmp5
	.byte	71
	.byte	0
	.section	__TEXT,__swift5_reflstr
l___unnamed_2:
	.asciz	"made"
	.section	__TEXT,__swift5_fieldmd
	.p2align	2, 0x0
_$s14CovenTranslate8SessionsCMF:
	.long	"_symbolic _____ 14CovenTranslate8SessionsC"-_$s14CovenTranslate8SessionsCMF
	.long	0
	.short	1
	.short	12
	.long	2
	.long	6
	.long	"_symbolic BD"-_$s14CovenTranslate8SessionsCMF-20
	.long	l___unnamed_1-_$s14CovenTranslate8SessionsCMF-24
	.long	2
	.long	"_symbolic SDySS_____G 11Translation0A7SessionC"-_$s14CovenTranslate8SessionsCMF-32
	.long	l___unnamed_2-_$s14CovenTranslate8SessionsCMF-36
	.section	__DATA,__const
	.p2align	3, 0x0
	.p2align	3, 0x0
	.p2align	3, 0x0
	.p2align	3, 0x0
	.p2align	3, 0x0
	.p2align	3, 0x0
	.p2align	3, 0x0
.zerofill __DATA,__bss,_$s14CovenTranslate8SessionsCScAAAMcMK,128,4
	.private_extern	_$s14CovenTranslate8SessionsCScAAAMc
	.section	__TEXT,__const
	.globl	_$s14CovenTranslate8SessionsCScAAAMc
	.p2align	2, 0x0
_$s14CovenTranslate8SessionsCScAAAMc:
	.long	l_got.$sScAMp-_$s14CovenTranslate8SessionsCScAAAMc+1
	.long	_$s14CovenTranslate8SessionsCMn-_$s14CovenTranslate8SessionsCScAAAMc-4
	.long	0
	.long	196608
	.long	1
	.long	l_got.$sScA15unownedExecutorScevgTq-_$s14CovenTranslate8SessionsCScAAAMc-20+1
	.long	_$s14CovenTranslate8SessionsCScAAAScA15unownedExecutorScevgTW-_$s14CovenTranslate8SessionsCScAAAMc-24
	.short	0
	.short	1
	.long	0
	.long	_$s14CovenTranslate8SessionsCScAAAMcMK-_$s14CovenTranslate8SessionsCScAAAMc-36
	.private_extern	"_symbolic _____Sg 10Foundation6LocaleV8LanguageV"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic _____Sg 10Foundation6LocaleV8LanguageV"
	.weak_definition	"_symbolic _____Sg 10Foundation6LocaleV8LanguageV"
	.p2align	1, 0x0
"_symbolic _____Sg 10Foundation6LocaleV8LanguageV":
	.byte	2
Ltmp6:
	.long	_$s10Foundation6LocaleV8LanguageVMn@GOT-Ltmp6
	.ascii	"Sg"
	.byte	0
	.private_extern	_$s10Foundation6LocaleV8LanguageVSgMd
	.section	__DATA,__data
	.globl	_$s10Foundation6LocaleV8LanguageVSgMd
	.weak_definition	_$s10Foundation6LocaleV8LanguageVSgMd
	.p2align	3, 0x0
_$s10Foundation6LocaleV8LanguageVSgMd:
	.space	8
	.private_extern	_$s10Foundation6LocaleV8LanguageVSgMR
	.section	__TEXT,__const
	.globl	_$s10Foundation6LocaleV8LanguageVSgMR
	.weak_definition	_$s10Foundation6LocaleV8LanguageVSgMR
	.p2align	3, 0x0
_$s10Foundation6LocaleV8LanguageVSgMR:
	.long	"_symbolic _____Sg 10Foundation6LocaleV8LanguageV"-_$s10Foundation6LocaleV8LanguageVSgMR
	.long	7
	.private_extern	"_symbolic _____ySS_____G s17_NativeDictionaryV 11Translation0C7SessionC"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic _____ySS_____G s17_NativeDictionaryV 11Translation0C7SessionC"
	.weak_definition	"_symbolic _____ySS_____G s17_NativeDictionaryV 11Translation0C7SessionC"
	.p2align	1, 0x0
"_symbolic _____ySS_____G s17_NativeDictionaryV 11Translation0C7SessionC":
	.byte	2
Ltmp7:
	.long	_$ss17_NativeDictionaryVMn@GOT-Ltmp7
	.ascii	"ySS"
	.byte	2
Ltmp8:
	.long	_$s11Translation0A7SessionCMn@GOT-Ltmp8
	.byte	71
	.byte	0
	.private_extern	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd
	.section	__DATA,__data
	.globl	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd
	.weak_definition	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd
	.p2align	3, 0x0
_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMd:
	.space	8
	.private_extern	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR
	.section	__TEXT,__const
	.globl	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR
	.weak_definition	_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR
	.p2align	3, 0x0
_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR:
	.long	"_symbolic _____ySS_____G s17_NativeDictionaryV 11Translation0C7SessionC"-_$ss17_NativeDictionaryVySS11Translation0C7SessionCGMR
	.long	14
.zerofill __DATA,__bss,_$s14CovenTranslate8SessionsC3all_Wz,8,3
	.private_extern	_$s14CovenTranslate8SessionsC3allACvpZ
	.globl	_$s14CovenTranslate8SessionsC3allACvpZ
.zerofill __DATA,__common,_$s14CovenTranslate8SessionsC3allACvpZ,8,3
	.private_extern	"_symbolic SaySSG"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic SaySSG"
	.weak_definition	"_symbolic SaySSG"
	.p2align	1, 0x0
"_symbolic SaySSG":
	.ascii	"SaySSG"
	.byte	0
	.private_extern	_$sSaySSGMd
	.section	__DATA,__data
	.globl	_$sSaySSGMd
	.weak_definition	_$sSaySSGMd
	.p2align	3, 0x0
_$sSaySSGMd:
	.space	8
	.private_extern	_$sSaySSGMR
	.section	__TEXT,__const
	.globl	_$sSaySSGMR
	.weak_definition	_$sSaySSGMR
	.p2align	3, 0x0
_$sSaySSGMR:
	.long	"_symbolic SaySSG"-_$sSaySSGMR
	.long	6
	.private_extern	_$sSaySSGSayxGSKsWL
	.section	__DATA,__data
	.globl	_$sSaySSGSayxGSKsWL
	.weak_definition	_$sSaySSGSayxGSKsWL
	.p2align	3, 0x0
_$sSaySSGSayxGSKsWL:
	.quad	0
	.private_extern	"_symbolic _____ySSG s23_ContiguousArrayStorageC"
	.section	__TEXT,__swift5_typeref
	.globl	"_symbolic _____ySSG s23_ContiguousArrayStorageC"
	.weak_definition	"_symbolic _____ySSG s23_ContiguousArrayStorageC"
	.p2align	1, 0x0
"_symbolic _____ySSG s23_ContiguousArrayStorageC":
	.byte	2
Ltmp9:
	.long	_$ss23_ContiguousArrayStorageCMn@GOT-Ltmp9
	.ascii	"ySSG"
	.byte	0
	.private_extern	_$ss23_ContiguousArrayStorageCySSGMd
	.section	__DATA,__data
	.globl	_$ss23_ContiguousArrayStorageCySSGMd
	.weak_definition	_$ss23_ContiguousArrayStorageCySSGMd
	.p2align	3, 0x0
_$ss23_ContiguousArrayStorageCySSGMd:
	.space	8
	.private_extern	_$ss23_ContiguousArrayStorageCySSGMR
	.section	__TEXT,__const
	.globl	_$ss23_ContiguousArrayStorageCySSGMR
	.weak_definition	_$ss23_ContiguousArrayStorageCySSGMR
	.p2align	3, 0x0
_$ss23_ContiguousArrayStorageCySSGMR:
	.long	"_symbolic _____ySSG s23_ContiguousArrayStorageC"-_$ss23_ContiguousArrayStorageCySSGMR
	.long	9
	.section	__TEXT,__swift5_proto
	.p2align	2, 0x0
l_$s14CovenTranslate8SessionsCScAAAHc:
	.long	_$s14CovenTranslate8SessionsCScAAAMc-l_$s14CovenTranslate8SessionsCScAAAHc
	.section	__TEXT,__swift5_types
	.p2align	2, 0x0
l_$s14CovenTranslate8SessionsCHn:
	.long	_$s14CovenTranslate8SessionsCMn-l_$s14CovenTranslate8SessionsCHn
	.private_extern	___swift_reflection_version
	.section	__TEXT,__const
	.globl	___swift_reflection_version
	.weak_definition	___swift_reflection_version
	.p2align	1, 0x0
___swift_reflection_version:
	.short	3
	.section	__DATA,__objc_classlist,regular,no_dead_strip
	.p2align	3, 0x0
_objc_classes_$s14CovenTranslate8SessionsCN:
	.quad	_$s14CovenTranslate8SessionsCN
	.section	__TEXT,__swift_as_entry,coalesced,no_dead_strip
	.p2align	2, 0x0
___swift_async_entry_functlets:
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_-___swift_async_entry_functlets
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaF-___swift_async_entry_functlets-4
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_-___swift_async_entry_functlets-8
	.long	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5-___swift_async_entry_functlets-12
	.section	__TEXT,__swift_as_ret,coalesced,no_dead_strip
	.p2align	2, 0x0
___swift_async_ret_functlets:
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TQ1_-___swift_async_ret_functlets
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTQ1_-___swift_async_ret_functlets-4
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TQ1_-___swift_async_ret_functlets-8
	.long	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TQ0_-___swift_async_ret_functlets-12
	.section	__TEXT,__swift_as_cont,coalesced,no_dead_strip
	.p2align	2, 0x0
___swift_async_cont_functlets:
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY0_-___swift_async_cont_functlets
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TY2_-___swift_async_cont_functlets-4
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY0_-___swift_async_cont_functlets-8
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY2_-___swift_async_cont_functlets-12
	.long	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTY3_-___swift_async_cont_functlets-16
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY0_-___swift_async_cont_functlets-20
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TY2_-___swift_async_cont_functlets-24
	.no_dead_strip	l__swift5_reflection_descriptor
	.no_dead_strip	l__swift5_reflection_descriptor.10
	.no_dead_strip	l__swift5_reflection_descriptor.2
	.no_dead_strip	l__swift5_reflection_descriptor.6
	.no_dead_strip	l_$s14CovenTranslate8SessionsCHn
	.no_dead_strip	_$s14CovenTranslate8SessionsCMF
	.no_dead_strip	l_$s14CovenTranslate8SessionsCScAAAHc
	.no_dead_strip	_$s14CovenTranslate9languagesyyySPys4Int8VGXCF
	.no_dead_strip	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtF
	.no_dead_strip	___swift_reflection_version
	.no_dead_strip	_coven_swift_languages
	.no_dead_strip	_coven_swift_translate
	.no_dead_strip	_objc_classes_$s14CovenTranslate8SessionsCN
	.no_dead_strip	___swift_async_entry_functlets
	.no_dead_strip	___swift_async_ret_functlets
	.no_dead_strip	___swift_async_cont_functlets
	.section	__TEXT,__const
	.p2align	3, 0x0
__MergedGlobals:
	.long	_$s14CovenTranslate9languagesyyySPys4Int8VGXCFyyYacfU_TA-__MergedGlobals
	.long	32
	.long	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA-__MergedGlobals-8
	.long	32
	.long	_$s14CovenTranslate9translateyys5Int64V_SPys4Int8VGA2GyAD_s5Int32VAGtXCtFyyYacfU_TA-__MergedGlobals-16
	.long	32
	.long	_$sxIeAgHr_xs5Error_pIegHrzo_s8SendableRzs5NeverORs_r0_lTRyt_Tg5TA.13-__MergedGlobals-24
	.long	32
	.section	__DATA,__const
	.p2align	3, 0x0
l_got.$sScAMp:
	.quad	_$sScAMp
	.p2align	3, 0x0
l_got.$sScA15unownedExecutorScevgTq:
	.quad	_$sScA15unownedExecutorScevgTq
	.section	__DATA,__objc_imageinfo,regular,no_dead_strip
L_OBJC_IMAGE_INFO:
	.long	0
	.long	100927296
	.globl	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvgTq
	.private_extern	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvgTq
	.alt_entry	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvgTq
_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvgTq = _$s14CovenTranslate8SessionsCMn+52
	.globl	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvsTq
	.private_extern	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvsTq
	.alt_entry	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvsTq
_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvsTq = _$s14CovenTranslate8SessionsCMn+60
	.globl	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvMTq
	.private_extern	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvMTq
	.alt_entry	_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvMTq
_$s14CovenTranslate8SessionsC4madeSDySS11Translation0E7SessionCGvMTq = _$s14CovenTranslate8SessionsCMn+68
	.globl	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTq
	.private_extern	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTq
	.alt_entry	_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTq
_$s14CovenTranslate8SessionsC9translateys5Int32V_SStSS_S2StYaFTq = _$s14CovenTranslate8SessionsCMn+76
	.globl	_$s14CovenTranslate8SessionsCACycfCTq
	.private_extern	_$s14CovenTranslate8SessionsCACycfCTq
	.alt_entry	_$s14CovenTranslate8SessionsCACycfCTq
_$s14CovenTranslate8SessionsCACycfCTq = _$s14CovenTranslate8SessionsCMn+84
	.globl	_$s14CovenTranslate8SessionsCN
	.private_extern	_$s14CovenTranslate8SessionsCN
	.alt_entry	_$s14CovenTranslate8SessionsCN
_$s14CovenTranslate8SessionsCN = _$s14CovenTranslate8SessionsCMf+24
	.weak_reference _$s11Translation0A7SessionCMa
	.weak_reference _$s11Translation0A7SessionC15installedSource6targetAC10Foundation6LocaleV8LanguageV_AJSgtcfC
	.weak_reference _$s11Translation0A7SessionC8ResponseVMa
	.weak_reference _$s11Translation0A5ErrorVMa
	.weak_reference _$s11Translation0A5ErrorV12notInstalledACvgZ
	.weak_reference _$s11Translation0A5ErrorV2teoiySbAC_s0B0_ptFZ
	.weak_reference _$s11Translation0A5ErrorV26unsupportedLanguagePairingACvgZ
	.weak_reference _$s11Translation0A5ErrorV25unsupportedSourceLanguageACvgZ
	.weak_reference _$s11Translation0A5ErrorV25unsupportedTargetLanguageACvgZ
	.weak_reference _$s11Translation0A7SessionC8ResponseV10targetTextSSvg
	.weak_reference _$s11Translation20LanguageAvailabilityCMa
	.weak_reference _$s11Translation20LanguageAvailabilityCACycfc
	.weak_reference _$s11Translation0A7SessionCMn
	.weak_reference _$s11Translation0A7SessionC9translateyAC8ResponseVSSYaKFTjTu
	.weak_reference _$s11Translation20LanguageAvailabilityC18supportedLanguagesSay10Foundation6LocaleV0B0VGvgTjTu
.subsections_via_symbols
#endif
