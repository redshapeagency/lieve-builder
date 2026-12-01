/* Searchable element picker and explicit class switches. Native selects own submission. */
( function () {
	'use strict';
	const root = document.querySelector( '[data-output-manager]' );
	if ( ! root ) { return; }
	const target = root.querySelector( '[data-output-target]' );
	const rows = [ ...root.querySelectorAll( '[data-output-row]' ) ];
	const pickers = [];
	const status = root.querySelector( '[data-output-status]' );
	const resetAll = root.querySelector( '[data-output-reset-all]' );
	const preview = root.querySelector( '[data-output-preview]' );
	const htmlIds = document.getElementById?.( 'lieve-setting-output_html_ids' );
	const dataIds = document.getElementById?.( 'lieve-setting-output_data_ids' );
	const controls = rows.map( row => {
		const select = row.querySelector( '[data-output-defaults]' ), custom = row.querySelector( '[data-output-custom]' ), reset = row.querySelector( '[data-output-reset]' );
		const toggles = [ ...row.querySelectorAll( '[data-output-toggle]' ) ];
		const idEnabled = row.querySelector( '[data-page-id-enabled]' ), idCustom = row.querySelector( '[data-page-id-custom]' );
		const isDefault = () => [ ...select.options ].every( option => option.selected ) && custom.value === '' && ( ! idEnabled || idEnabled.checked && idCustom.value === '' );
		function refresh() {
			toggles.forEach( toggle => { toggle.checked = [ ...select.options ].some( option => option.value === toggle.dataset.outputToggle && option.selected ); } );
			reset.disabled = isDefault();
		}
		function resetDefaults() {
			[ ...select.options ].forEach( option => { option.selected = true; } ); custom.value = ''; custom.removeAttribute( 'aria-invalid' ); refresh();
			if ( idEnabled ) { idEnabled.checked = true; idCustom.value = ''; idCustom.removeAttribute( 'aria-invalid' ); refresh(); }
		}
		toggles.forEach( toggle => toggle.addEventListener( 'change', () => {
			const option = [ ...select.options ].find( item => item.value === toggle.dataset.outputToggle );
			if ( option ) { option.selected = toggle.checked; select.dispatchEvent( new Event( 'change', { bubbles: true } ) ); }
		} ) );
		function changed() { refresh(); refreshAll(); refreshPreview(); }
		select.addEventListener( 'change', changed ); custom.addEventListener( 'input', changed ); custom.addEventListener( 'change', changed );
		idEnabled?.addEventListener( 'change', changed ); idCustom?.addEventListener( 'input', changed );
		reset.addEventListener( 'click', () => {
			resetDefaults();
			select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
			status.textContent = row.dataset.outputLabel + ' reset to defaults. Save Settings to apply.';
		} );
		refresh(); return { row, select, custom, idEnabled, idCustom, refresh, isDefault, resetDefaults };
	} );
	function refreshPreview() {
		if ( ! preview ) { return; }
		const current = controls.find( item => item.row.dataset.outputRow === target.value );
		if ( ! current ) { preview.hidden = true; return; }
		const widget = target.value.startsWith( 'element-' );
		const global = widget ? controls.find( item => item.row.dataset.outputRow === 'elements' ) : null;
		const selected = item => Array.from( item.select.selectedOptions, option => option.value );
		const fixedClasses = selected( current ).filter( name => ! name.startsWith( 'wp:' ) );
		const customClasses = value => value.trim().split( /\s+/ ).filter( name => /^(?:--|[a-zA-Z_]|-[a-zA-Z_])[a-zA-Z0-9_-]*$/.test( name ) && name.length <= 100 ).slice( 0, 30 );
		const classes = [ ...new Set( [
			...( global ? selected( global ) : [] ), ...fixedClasses,
			...( global ? customClasses( global.custom.value ) : [] ), ...customClasses( current.custom.value ),
		] ) ];
		const pageId = current.idCustom?.value || current.row.querySelector( '[data-page-id-settings]' )?.dataset.pageIdDefault || '';
		const id = widget || target.value === 'elements' ? htmlIds?.checked ? 'lieve-{number}' : '' : current.idEnabled?.checked && /^[A-Za-z_][A-Za-z0-9_-]{0,127}$/.test( pageId ) ? pageId : '';
		const attributes = [];
		if ( id ) { attributes.push( 'id="' + id + '"' ); }
		if ( ( widget || target.value === 'elements' ) && dataIds?.checked ) { attributes.push( 'data-lieve-id="lieve-data-{number}"' ); }
		if ( classes.length ) { attributes.push( 'class="' + classes.join( ' ' ) + '"' ); }
		preview.querySelector( '[data-output-preview-attrs]' ).textContent = attributes.join( '\n' ) || 'No IDs or fixed classes in this draft.';
		preview.querySelector( '[data-output-preview-context]' ).hidden = ! selected( current ).some( name => name.startsWith( 'wp:' ) );
		preview.hidden = false;
	}
	htmlIds?.addEventListener( 'change', refreshPreview );
	dataIds?.addEventListener( 'change', refreshPreview );
	function refreshAll() { resetAll.disabled = controls.every( item => item.isDefault() ); }
	resetAll.addEventListener( 'click', () => {
		close(); controls.forEach( item => item.resetDefaults() ); refreshAll(); refreshPreview();
		root.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		status.textContent = 'All output classes and page IDs reset to defaults. Other Settings tabs are unchanged. Save Settings to apply, or Cancel to undo.';
	} );
	function close() { pickers.forEach( picker => picker.close() ); }
	function show() { close(); rows.forEach( row => { row.hidden = row.dataset.outputRow !== target.value; } ); refreshPreview(); }
	function picker( select, mount = root, searchLabel = 'Search elements' ) {
		const trigger = select.nextElementSibling, summary = trigger.querySelector( 'span' );
		const label = select.getAttribute( 'aria-label' );
		const lookup = select.dataset.settingsLookup;
		const menu = document.createElement( 'div' ); menu.className = 'lieve-ds-select-menu lieve-settings-class-menu'; menu.hidden = true;
		const find = document.createElement( 'div' ); find.className = 'lieve-ds-select-find';
		const search = document.createElement( 'input' ); search.type = 'search'; search.placeholder = searchLabel + '…'; search.setAttribute( 'aria-label', searchLabel ); search.autocomplete = 'off'; find.append( search );
		const list = document.createElement( 'div' ); list.className = 'lieve-ds-select-list'; list.id = select.id + '-options'; list.setAttribute( 'role', 'listbox' ); list.setAttribute( 'aria-label', label );
		const empty = document.createElement( 'p' ); empty.className = 'lieve-ds-select-empty'; empty.textContent = 'No matches found.'; empty.hidden = true; empty.setAttribute( 'role', 'status' );
		function buildEntry( option ) {
			const button = document.createElement( 'button' ); button.type = 'button'; button.className = 'lieve-ds-select-option'; button.tabIndex = -1; button.setAttribute( 'role', 'option' );
			const text = document.createElement( 'span' ); text.textContent = option.textContent;
			button.append( text );
			const group = document.createElement( 'small' ); group.textContent = option.dataset?.lookupGroup || option.parentElement.label || ''; if ( group.textContent ) { button.append( group ); }
			button.addEventListener( 'click', event => choose( option, event.detail > 0 ) ); list.append( button ); return { option, button, group: group.textContent };
		}
		let entries = Array.from( select.options, buildEntry );
		menu.append( find, list, empty ); mount.append( menu );
		select.tabIndex = -1; select.setAttribute( 'aria-hidden', 'true' ); trigger.setAttribute( 'aria-controls', list.id );
		if ( select.getAttribute( 'aria-describedby' ) ) { trigger.setAttribute( 'aria-describedby', select.getAttribute( 'aria-describedby' ) ); }
		let visible = entries, active = 0, pendingLookup = null, lookupTimer = null;
		function update() {
			const selected = entries.filter( entry => entry.option.selected );
			summary.textContent = selected[0]?.option.textContent || 'Select element';
			entries.forEach( entry => { entry.button.setAttribute( 'aria-selected', String( entry.option.selected ) ); entry.button.classList.toggle( 'is-chosen', entry.option.selected ); } );
		}
		function filter() {
			const term = search.value.trim().toLocaleLowerCase();
			entries.forEach( entry => { entry.button.hidden = entry.option.dataset?.lookupTerm !== term && ! ( entry.group + ' ' + entry.option.textContent ).toLocaleLowerCase().includes( term ); } );
			visible = entries.filter( entry => ! entry.button.hidden ); empty.hidden = visible.length > 0; active = Math.max( 0, visible.findIndex( entry => entry.option.selected ) );
		}
		function cancelLookup() {
			window.clearTimeout( lookupTimer );
			pendingLookup?.abort();
			pendingLookup = null;
		}
		function loadOptions( delay = 180 ) {
			if ( ! lookup ) { return; }
			cancelLookup();
			const term = search.value.trim(), controller = new AbortController();
			pendingLookup = controller;
			empty.textContent = 'Searching published content…'; empty.hidden = false;
			lookupTimer = window.setTimeout( async () => {
				try {
					const url = new URL( lookup, window.location.href );
					if ( url.origin !== window.location.origin ) { throw new Error( 'Invalid lookup URL' ); }
					url.searchParams.set( 'search', term );
					const response = await ( window.LieveTransport?.fetch || window.fetch.bind( window ) )( url.href, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal, headers: { 'X-WP-Nonce': window.LieveSettingsConfig.nonce } } );
					const rows = await response.json();
					if ( controller.signal.aborted ) { return; }
					if ( ! response.ok || ! Array.isArray( rows ) ) { throw new Error( 'Content lookup failed' ); }
					const choice = select.value;
					Array.from( select.options ).forEach( option => { if ( option.value && option.value !== choice ) { option.remove(); } } );
					for ( const row of rows ) {
						if ( ! Number.isSafeInteger( row?.id ) || row.id < 1 || typeof row.label !== 'string' || typeof row.url !== 'string' ) { continue; }
						const value = String( row.id );
						const existing = Array.from( select.options ).find( option => option.value === value );
						const option = existing || document.createElement( 'option' );
						option.value = value; option.textContent = row.label;
						option.dataset.scanUrl = row.url;
						option.dataset.lookupGroup = [ row.type, '#' + value ].filter( Boolean ).join( ' · ' );
						option.dataset.lookupTerm = term.toLocaleLowerCase();
						if ( ! existing ) { select.append( option ); }
					}
					select.value = choice;
					const focusInList = list.contains( document.activeElement );
					list.replaceChildren(); entries = Array.from( select.options, buildEntry );
					empty.textContent = 'No matching published content.';
					update(); filter(); position();
					if ( focusInList ) { search.focus( { preventScroll: true } ); }
				} catch ( error ) {
					if ( controller.signal.aborted ) { return; }
					empty.textContent = 'Published content could not be loaded. Search again to retry.';
					empty.hidden = false; position();
				} finally { if ( pendingLookup === controller ) { pendingLookup = null; } }
			}, delay );
		}
		function position() {
			if ( menu.hidden ) { return; }
			const anchor = trigger.getBoundingClientRect(), width = Math.max( 0, Math.min( anchor.width, window.innerWidth - 16 ) );
			menu.style.width = width + 'px'; menu.style.left = Math.max( 8, Math.min( anchor.left, window.innerWidth - width - 8 ) ) + 'px';
			const below = window.innerHeight - anchor.bottom - 12, above = anchor.top - 12, upwards = below < 220 && above > below;
			menu.style.maxHeight = Math.max( 0, Math.min( 340, window.innerHeight - 16, upwards ? above : below ) ) + 'px';
			menu.style.top = Math.max( 8, Math.min( upwards ? anchor.top - menu.offsetHeight - 4 : anchor.bottom + 4, window.innerHeight - menu.offsetHeight - 8 ) ) + 'px';
		}
		function shut( focus = false, pointer = false ) {
			if ( lookup ) { cancelLookup(); }
			if ( ! menu.hidden ) { menu.hidden = true; menu.classList.remove( 'is-open' ); trigger.setAttribute( 'aria-expanded', 'false' ); }
			if ( focus ) {
				if ( pointer ) { trigger.classList.add( 'lieve-select-pointer-return' ); }
				else { trigger.classList.remove( 'lieve-select-pointer-return' ); }
				trigger.focus();
			}
		}
		function highlight( index ) { if ( ! visible.length ) { return; } active = ( index + visible.length ) % visible.length; entries.forEach( entry => entry.button.classList.toggle( 'is-over', entry === visible[ active ] ) ); visible[ active ].button.focus(); visible[ active ].button.scrollIntoView( { block: 'nearest' } ); }
		function open() { close(); search.value = ''; filter(); update(); entries.forEach( entry => entry.button.classList.remove( 'is-over' ) ); menu.hidden = false; position(); void menu.offsetWidth; menu.classList.add( 'is-open' ); trigger.setAttribute( 'aria-expanded', 'true' ); search.focus(); loadOptions( 0 ); }
		function choose( option, pointer = false ) {
			if ( select.disabled ) { return; }
			select.value = option.value;
			update(); select.dispatchEvent( new Event( 'input', { bubbles: true } ) ); select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
			shut( true, pointer );
		}
		trigger.addEventListener( 'click', event => menu.hidden ? open() : shut( true, event.detail > 0 ) );
		trigger.addEventListener( 'blur', () => trigger.classList.remove( 'lieve-select-pointer-return' ) );
		trigger.addEventListener( 'keydown', event => { if ( [ 'ArrowDown', 'ArrowUp' ].includes( event.key ) ) { event.preventDefault(); open(); } } );
		menu.addEventListener( 'keydown', event => {
			if ( event.key === 'Escape' ) { event.preventDefault(); event.stopPropagation(); shut( true ); }
			else if ( event.key === 'Tab' ) { shut( true ); }
			else if ( [ 'ArrowDown', 'ArrowUp', 'Home', 'End' ].includes( event.key ) ) {
				if ( event.target === search && [ 'Home', 'End' ].includes( event.key ) ) { return; }
				event.preventDefault(); highlight( event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1 : event.target === search ? ( event.key === 'ArrowDown' ? 0 : visible.length - 1 ) : active + ( event.key === 'ArrowDown' ? 1 : -1 ) );
			} else if ( event.key === 'Enter' || event.key === ' ' && event.target !== search ) { event.preventDefault(); if ( visible[ active ] ) { choose( visible[ active ].option ); } }
		} );
		search.addEventListener( 'input', () => { filter(); loadOptions(); position(); } ); select.addEventListener( 'change', update );
		document.addEventListener( 'pointerdown', event => { if ( ! menu.contains( event.target ) && ! trigger.contains( event.target ) ) { shut(); } }, true );
		window.addEventListener( 'resize', position ); window.addEventListener( 'scroll', event => { if ( ! menu.contains( event.target ) ) { position(); } }, true ); update();
		return { close: shut, refresh: update };
	}
	pickers.push( picker( target ) ); target.addEventListener( 'change', show );
	document.querySelectorAll( '[data-settings-select]' ).forEach( select => { pickers.push( picker( select, select.parentElement, select.dataset.settingsSearch || 'Search loading methods' ) ); } );
	window.LieveSettingsClasses = { close, refresh() { close(); controls.forEach( item => item.refresh() ); refreshAll(); refreshPreview(); pickers.forEach( item => item.refresh() ); status.textContent = ''; }, reveal( field ) { const row = field.closest( '[data-output-row]' ); if ( row ) { target.value = row.dataset.outputRow; show(); pickers[0].refresh(); } } };
	show(); refreshAll();
}() );
