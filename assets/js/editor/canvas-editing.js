( function () {
	'use strict';
	window.LieveEditorControllers ||= {};

	const textProperties = { heading: 'content', 'text-basic': 'content', text: 'content', button: 'label', 'text-link': 'label' };
	const sides = [ 'top', 'right', 'bottom', 'left' ];
	const capitalize = value => value[0].toUpperCase() + value.slice( 1 );
	const clamp = ( value, low, high ) => Math.max( low, Math.min( value, high ) );
	const pencil = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1L20 7.5a1.4 1.4 0 0 0 0-2l-1.5-1.5a1.4 1.4 0 0 0-2 0L5 15.5 4 20Z"/></svg>';
	const dragGrip = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>';
	const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

	window.LieveEditorControllers['canvas-editing'] = function create( lieveContext ) {
	function mountCanvasEditing() {
		const layer = document.createElement( 'div' );
		layer.className = 'lieve-canvas-editing';
		layer.hidden = true;
		layer.innerHTML = '<div class="lieve-canvas-selection-bar" role="group" aria-label="Selected element"><span data-canvas-selection-label></span><button type="button" data-canvas-edit-text aria-label="Edit text" aria-expanded="false" data-tooltip="Edit text">' + pencil + '</button><button type="button" data-canvas-edit-spacing aria-label="Edit spacing" aria-expanded="false" data-tooltip="Edit spacing">' + lieveContext.styleCategoryIcon( 'Spacing' ) + '</button></div><div class="lieve-canvas-edit-panel" role="group" hidden></div><div class="lieve-canvas-spacing-handles" aria-hidden="true" hidden></div>';
		lieveContext.app.appendChild( layer );
		const bar = layer.querySelector( '.lieve-canvas-selection-bar' );
		lieveContext.app.querySelector( '.lieve-canvas-actions' ).appendChild( bar );
		bar.hidden = true;
		const label = bar.querySelector( '[data-canvas-selection-label]' );
		const dragButton = document.createElement( 'button' );
		dragButton.type = 'button'; dragButton.dataset.canvasDragHandle = '';
		dragButton.setAttribute( 'aria-label', 'Move selected element' );
		dragButton.setAttribute( 'aria-haspopup', 'menu' );
		dragButton.title = 'Drag to move';
		dragButton.innerHTML = dragGrip;
		dragButton.hidden = true;
		bar.prepend( dragButton );
		const textButton = bar.querySelector( '[data-canvas-edit-text]' );
		const spacingButton = bar.querySelector( '[data-canvas-edit-spacing]' );
		const panel = layer.querySelector( '.lieve-canvas-edit-panel' );
		const grips = layer.querySelector( '.lieve-canvas-spacing-handles' );
		const fields = new Map();
		let selected = null, moveRoot = null, editor = null, drag = null, position = null, disposed = false;

		dragButton.addEventListener( 'pointerdown', event => {
			if ( moveRoot && ! event.defaultPrevented && ! event.ctrlKey && ! event.metaKey && ! event.altKey && ! event.shiftKey ) { lieveContext.canvasDrag?.selectionPointerDown?.( event, moveRoot ); }
		} );
		dragButton.addEventListener( 'click', event => {
			if ( ! event.isTrusted || event.detail !== 0 || ! moveRoot ) { return; }
			const rect = dragButton.getBoundingClientRect();
			lieveContext.openContextMenu( lieveContext.state.selectedId, rect.left, rect.bottom + 5, dragButton, { keyboard: true } );
		} );

		function viewportActive() {
			const viewport = lieveContext.viewport?.readiness?.();
			return ! disposed && ( ! viewport || ! viewport.destroyed && ! viewport.suspended );
		}

		function selection( root ) {
			const id = lieveContext.state.selectedId;
			const node = lieveContext.findNode( lieveContext.state.document.children, id );
			if ( ! node || ! root || ! viewportActive() || node.type === 'html' ) { return null; }
			const { identity, status } = lieveContext.canvasIdentity().resolve( root );
			if ( ! [ 'resolved', 'opaque' ].includes( status ) || identity.selectId !== id || identity.kind !== node.type || ! [ 'document', 'template-document', 'component-document' ].includes( identity.context.scope ) ) { return null; }
			return { root, node, instance: identity.instance, model: lieveContext.state.document };
		}

		function current( owner ) {
			const live = owner && selection( owner.root );
			return Boolean( live && live.node === owner.node && live.instance === owner.instance && live.model === owner.model );
		}

		function textProperty( owner ) {
			const property = owner && Object.hasOwn( textProperties, owner.node.type ) ? textProperties[owner.node.type] : null;
			return property && ! lieveContext.dynamicData?.parse( owner.node.props[property] ) ? property : null;
		}

		function canSpace( owner ) {
			return owner && ! lieveContext.editingClass() && lieveContext.styleTarget === 'root' && lieveContext.styleState === 'normal';
		}

		function spacingCurrent( session ) {
			return session?.kind === 'spacing' && current( session.owner ) && canSpace( session.owner ) && lieveContext.styleDevice === session.device;
		}

		function focusCanvas() {
			const surface = lieveContext.app.querySelector( '[data-lieve-canvas-input]' );
			( surface || selected?.root || lieveContext.viewport?.stage )?.focus( { preventScroll: true } );
		}

		function stopDrag() {
			const active = drag;
			if ( ! active ) { return null; }
			drag = null;
			const { grip, pointer, style, property, original, priority, hadStyle } = active;
			if ( grip.hasPointerCapture( pointer ) ) { grip.releasePointerCapture( pointer ); }
			if ( original ) { style.setProperty( property, original, priority ); } else { style.removeProperty( property ); }
			if ( ! hadStyle && ! style.length ) { active.session.owner.root.removeAttribute( 'style' ); }
			grip.classList.remove( 'is-dragging' );
			measurement.hidden = true;
			return active;
		}

		function close( returnFocus = false ) {
			const previous = editor;
			stopDrag();
			editor = null;
			previous?.rich?.destroy();
			restorePlainText( previous );
			fields.clear();
			panel.replaceChildren();
			panel.hidden = grips.hidden = true;
			bar.hidden = ! viewportActive() || layer.hidden && ! moveRoot;
			textButton.setAttribute( 'aria-expanded', 'false' );
			spacingButton.setAttribute( 'aria-expanded', 'false' );
			if ( returnFocus ) {
				layout();
				const button = previous?.kind === 'text' ? textButton : spacingButton;
				if ( ! layer.hidden && ! button.hidden ) { button.focus( { preventScroll: true } ); } else { focusCanvas(); }
			}
		}

		function place( item, left, top ) {
			item.style.left = left + 'px';
			item.style.top = top + 'px';
		}

		function scale() {
			return lieveContext.viewport?.toParent( { left: 0, top: 0, width: 1, height: 1 } ).width || 1;
		}

		function setRect( element, rect ) {
			place( element, rect.left, rect.top );
			element.style.width = Math.max( 0, rect.right - rect.left ) + 'px';
			element.style.height = Math.max( 0, rect.bottom - rect.top ) + 'px';
		}

		function plainTextPreview( session ) {
			const root = session.owner.root;
			if ( root.childNodes.length !== 1 || root.firstChild.nodeType !== 3 ) { return; }
			const node = root.firstChild;
			session.preview = { node, original: node.data, ink: null };
		}

		function restoreInk( root, preview ) {
			if ( ! preview?.ink ) { return; }
			const { hadStyle, properties } = preview.ink;
			for ( const [ property, value, priority ] of properties ) {
				if ( value ) { root.style.setProperty( property, value, priority ); } else { root.style.removeProperty( property ); }
			}
			if ( ! hadStyle && ! root.style.length ) { root.removeAttribute( 'style' ); }
			preview.ink = null;
		}

		function restorePlainText( session ) {
			const preview = session?.preview;
			if ( ! preview ) { return; }
			restoreInk( session.owner.root, preview );
			if ( preview.node.parentNode === session.owner.root ) { preview.node.data = preview.original; }
		}

		function layoutPlainText( session ) {
			const { stage, full, visible } = position;
			const { owner, field, preview } = session;
			const css = window.getComputedStyle( owner.root );
			const zoom = scale();
			const length = property => ( parseFloat( css.getPropertyValue( property ) ) || 0 ) * zoom;
			const content = {
				left: full.left + length( 'border-left-width' ) + length( 'padding-left' ),
				top: full.top + length( 'border-top-width' ) + length( 'padding-top' ),
				right: full.right - length( 'border-right-width' ) - length( 'padding-right' ),
				bottom: full.bottom - length( 'border-bottom-width' ) - length( 'padding-bottom' ),
			};
			const fontSize = parseFloat( css.fontSize ) * zoom;
			const availableWidth = Math.min( stage.right - 4, content.right ) - Math.max( stage.left + 4, content.left );
			const clip = [ 'left', 'top', 'right', 'bottom' ].some( edge => Math.abs( full[edge] - visible[edge] ) > 2 );
			// At tiny zooms and on clipped elements, use a readable field next to the preview.
			const inline = preview?.node.parentNode === owner.root && fontSize >= 10 && availableWidth >= 16 && ! clip;
			panel.dataset.layout = inline ? 'inline' : 'readable';
			if ( ! inline ) {
				restoreInk( owner.root, preview );
				field.removeAttribute( 'style' );
				return visible;
			}
			if ( ! preview.ink ) {
				const style = owner.root.style, color = css.color;
				const properties = [ 'color', '-webkit-text-fill-color', 'text-shadow' ].map( property => [ property, style.getPropertyValue( property ), style.getPropertyPriority( property ) ] );
				preview.ink = { color, properties, hadStyle: owner.root.hasAttribute( 'style' ) };
				properties.forEach( ( [ property ] ) => style.setProperty( property, property === 'text-shadow' ? 'none' : 'transparent', 'important' ) );
			}
			const lineHeight = css.lineHeight === 'normal' ? 'normal' : length( 'line-height' ) + 'px';
			const rect = { ...content, right: content.left + Math.max( 16, availableWidth ), bottom: Math.max( content.bottom, content.top + fontSize ) };
			setRect( field, rect );
			Object.assign( field.style, {
				color: preview.ink.color, fontSize: fontSize + 'px', lineHeight, fontFamily: css.fontFamily, fontWeight: css.fontWeight,
				fontStyle: css.fontStyle, textAlign: css.textAlign, direction: css.direction, textTransform: css.textTransform,
				letterSpacing: length( 'letter-spacing' ) + 'px', wordSpacing: length( 'word-spacing' ) + 'px',
			} );
			return rect;
		}

		function layoutSpacing( { full, stage, canvas } ) {
			const middleX = ( full.left + full.right ) / 2, middleY = ( full.top + full.bottom ) / 2;
			const points = { top: [ middleX, full.top ], right: [ full.right, middleY ], bottom: [ middleX, full.bottom ], left: [ full.left, middleY ] };
			const values = spacingValues( editor, true ), css = window.getComputedStyle( editor.owner.root ), zoom = scale();
			const padding = editor.mode === 'padding';
			const length = property => ( parseFloat( css.getPropertyValue( property ) ) || 0 ) * zoom;
			const inner = padding ? {
				left: full.left + length( 'border-left-width' ),
				right: full.right - length( 'border-right-width' ),
				top: full.top + length( 'border-top-width' ),
				bottom: full.bottom - length( 'border-bottom-width' ),
			} : full;
			// The horizontal padding owns the corner areas, so bands never paint twice.
			const sideTop = inner.top + ( padding ? length( 'padding-top' ) : 0 );
			const sideBottom = inner.bottom - ( padding ? length( 'padding-bottom' ) : 0 );
			for ( const [ side, grip ] of handles ) {
				const [ x, y ] = points[side];
				const horizontal = side === 'top' || side === 'bottom';
				const span = horizontal ? full.bottom - full.top : full.right - full.left;
				const cross = clamp( span - 2, 10, 20 );
				const direction = side === 'top' || side === 'left' ? -1 : 1;
				// Give opposing targets separate hit areas when the box is only a few pixels thick.
				const clearance = Math.max( 0, ( cross + 2 - span ) / 2 ) * direction;
				const gripX = horizontal ? x : x + clearance, gripY = horizontal ? y + clearance : y;
				grip.style.setProperty( '--lv-grip-cross', cross + 'px' );
				const fits = gripX >= stage.left + 4 && gripX <= stage.right - 4 && gripY >= stage.top + 4 && gripY <= stage.bottom - 4;
				grip.hidden = drag?.grip !== grip && ( ! fits || ! dragValue( editor, side, values, css ) );
				place( grip, gripX, gripY );

				const range = length( editor.mode + '-' + side );
				const anchor = inner[side];
				const end = anchor + range * ( padding ? -direction : direction );
				const low = Math.min( anchor, end ), high = Math.max( anchor, end ), clip = padding ? canvas : stage;
				const band = bands.get( side );
				const rect = {
					left: Math.max( clip.left, horizontal ? inner.left : low ), right: Math.min( clip.right, horizontal ? inner.right : high ),
					top: Math.max( clip.top, horizontal ? low : sideTop ), bottom: Math.min( clip.bottom, horizontal ? high : sideBottom ),
				};
				band.hidden = rect.right <= rect.left || rect.bottom <= rect.top;
				if ( ! band.hidden ) { setRect( band, rect ); }
				band.dataset.negative = String( range < 0 );
			}
			if ( drag && drag.value !== null ) {
				measurement.textContent = drag.value;
				measurement.hidden = false;
				place( measurement, clamp( drag.x + 12, stage.left + 6, stage.right - measurement.offsetWidth - 6 ),
					clamp( drag.y - measurement.offsetHeight - 8, stage.top + 6, stage.bottom - measurement.offsetHeight - 6 ) );
			}
		}

		function layout() {
			if ( layer.hidden || ! position || ! editor ) { return; }
			const { visible, stage } = position;
			const gutter = 6;
			const room = Math.max( 0, stage.right - stage.left - 2 * gutter );
			panel.style.maxWidth = Math.max( 0, room ) + 'px';
			panel.style.maxHeight = Math.max( 0, stage.bottom - stage.top - 2 * gutter ) + 'px';
			const anchor = editor.kind === 'text' && ! editor.formatted ? layoutPlainText( editor ) : visible;
			const panelWidth = panel.offsetWidth, panelHeight = panel.offsetHeight, gap = 12;
			const nextTop = anchor.bottom + gap;
			const above = anchor.top - panelHeight - gap;
			if ( ! drag ) {
				const beside = editor.kind === 'spacing' && visible.right + gap + panelWidth <= stage.right - gutter;
				const top = beside ? visible.top : nextTop + panelHeight <= stage.bottom - gutter || above < stage.top + gutter ? nextTop : above;
				place( panel, clamp( beside ? visible.right + gap : anchor.left, stage.left + gutter, stage.right - panelWidth - gutter ),
					clamp( top, stage.top + gutter, stage.bottom - panelHeight - gutter ) );
			}
			if ( editor.kind === 'spacing' ) { layoutSpacing( position ); }
		}

		function sync( root, geometry, name ) {
			if ( disposed ) { return; }
			selected = selection( root );
			const identity = root && lieveContext.canvasIdentity().resolve( root ).identity;
			const id = lieveContext.state.selectedId;
			moveRoot = lieveContext.parentOwnedCanvas && identity?.selectId === id && lieveContext.findNode( lieveContext.state.document.children, id ) ? root : null;
			dragButton.hidden = ! moveRoot;
			position = geometry;
			const focused = layer.contains( document.activeElement ) || bar.contains( document.activeElement );
			layer.hidden = ! geometry || ! viewportActive();
			bar.hidden = ! viewportActive() || ! geometry && ! moveRoot || editor?.kind === 'text';
			textButton.hidden = ! geometry || ! textProperty( selected );
			spacingButton.hidden = ! geometry || ! canSpace( selected );
			label.textContent = name;
			if ( editor && ( ! current( editor.owner ) || editor.kind === 'spacing' && ! spacingCurrent( editor ) ) ) { close(); if ( focused ) { focusCanvas(); } }
			if ( layer.hidden && focused && ( bar.hidden || ! bar.contains( document.activeElement ) ) ) { focusCanvas(); }
			layout();
		}

		function panelHeader( title ) {
			panel.innerHTML = '<div class="lieve-canvas-edit-heading"><strong></strong><button type="button" data-canvas-edit-close aria-label="Close editor">' + closeIcon + '</button></div>';
			panel.querySelector( 'strong' ).textContent = title;
			panel.setAttribute( 'aria-label', title );
		}

		function openText( hit = null ) {
			const owner = selected, property = textProperty( owner );
			if ( layer.hidden || ! property || ! current( owner ) || hit && ( ! owner.root.contains( hit ) || lieveContext.canvasIdentity().resolve( hit ).identity?.instance !== owner.instance ) ) { return false; }
			if ( editor?.kind === 'text' ) { return false; }
			close();
			const value = String( owner.node.props[property] ?? '' );
			const rich = owner.node.type === 'text';
			const session = { kind: 'text', owner, property, value, formatted: rich };
			editor = session;
			textButton.setAttribute( 'aria-expanded', 'true' );
			bar.hidden = true;
			if ( rich ) { panelHeader( 'Rich text' ); } else { panel.setAttribute( 'aria-label', 'Edit text' ); }
			panel.dataset.kind = rich ? 'rich-text' : 'text';
			delete panel.dataset.layout;
			panel.insertAdjacentHTML( 'beforeend', rich ? lieveContext.richTextControl( 'Rich Text', property ) :
				( owner.node.type === 'button' || owner.node.type === 'text-link' ? '<input type="text" aria-label="Label" data-canvas-text-value>' : '<textarea rows="3" aria-label="Text" data-canvas-text-value></textarea>' ) );
			panel.insertAdjacentHTML( 'beforeend', '<div class="lieve-canvas-edit-actions"><button type="button" class="lieve-button-secondary" data-canvas-edit-close>Cancel</button><button type="button" class="lieve-button-primary" data-canvas-text-apply>Apply</button></div>' );
			panel.hidden = false;
			session.field = panel.querySelector( 'textarea, input' );
			session.field.value = value;
			if ( rich ) {
				panel.querySelector( '[data-dynamic-prop]' ).remove();
				session.rich = window.LieveRichText?.mount( {
					root: panel.querySelector( '[data-rich-text]' ), textarea: session.field, app: lieveContext.app, dynamicData: lieveContext.dynamicData, ...lieveContext.config.richText,
					isCurrent: () => editor === session && current( owner ), onSave: () => { if ( applyText() ) { lieveContext.save(); } },
				} );
			} else { plainTextPreview( session ); }
			layout();
			( rich ? panel.querySelector( '[role="toolbar"] button, [data-canvas-text-apply]' ) : session.field ).focus( { preventScroll: true } );
			if ( ! rich ) { session.field.setSelectionRange( value.length, value.length ); }
			return true;
		}

		function applyText() {
			const session = editor;
			if ( session?.kind !== 'text' || ! current( session.owner ) || lieveContext.state.saving ) { return false; }
			session.rich?.flush();
			const value = session.field.value;
			const { node } = session.owner;
			if ( String( node.props[session.property] ?? '' ) !== session.value ) { close( true ); return false; }
			close();
			if ( value !== session.value ) {
				lieveContext.liveEdit = null;
				lieveContext.liveChange( node.id + ':prop:' + session.property, () => { node.props[session.property] = value; } );
				lieveContext.liveEdit = null;
				lieveContext.preserveInspectorScroll( lieveContext.renderInspector );
			}
			focusCanvas();
			return true;
		}

		function spacingValues( session, inherited = false ) {
			const fn = inherited ? lieveContext.styles.effectiveValues : lieveContext.styles.ownValues;
			return fn( session.owner.node, 'root', session.device, 'normal' );
		}

		function syncFields() {
			if ( editor?.kind !== 'spacing' ) { return; }
			const own = spacingValues( editor ), inherited = spacingValues( editor, true );
			const css = window.getComputedStyle( editor.owner.root );
			for ( const [ property, field ] of fields ) {
				if ( field === document.activeElement && field.getAttribute( 'aria-invalid' ) === 'true' ) { continue; }
				field.value = own[property] || '';
				field.placeholder = inherited[property] || css.getPropertyValue( property ) || '0px';
			}
		}

		function changeSpacing( session, property, raw ) {
			if ( ! spacingCurrent( session ) || lieveContext.state.saving ) { return false; }
			const value = lieveContext.styles.safeValue( property, raw );
			if ( raw && ( ! value || ! lieveContext.dynamicData?.parse( value ) && ! window.CSS.supports( property, value ) ) ) { return false; }
			if ( value !== ( spacingValues( session )[property] || '' ) ) {
				lieveContext.liveEdit = null;
				lieveContext.liveChange( session.owner.node.id + ':style:root:' + session.device + ':normal:' + property,
					() => lieveContext.styles.write( session.owner.node, 'root', session.device, 'normal', property, value ), true );
				lieveContext.liveEdit = null;
				lieveContext.preserveInspectorScroll( lieveContext.renderInspector );
			}
			syncFields(); layout();
			return true;
		}

		function spacingMode( mode ) {
			stopDrag();
			editor.mode = mode;
			grips.dataset.mode = mode;
			panel.dataset.mode = mode;
			panel.querySelectorAll( '[data-spacing-mode]' ).forEach( button => button.setAttribute( 'aria-pressed', String( button.dataset.spacingMode === mode ) ) );
			fields.clear();
			panel.querySelector( '.lieve-canvas-spacing-values' ).innerHTML = sides.map( side =>
				'<label data-spacing-side="' + side + '"><span>' + capitalize( side ) + '</span><input type="text" autocomplete="off" spellcheck="false" data-spacing-property="' + mode + '-' + side + '"></label>' ).join( '' ) + '<span class="lieve-canvas-box-diagram" aria-hidden="true"></span>';
			panel.querySelectorAll( '[data-spacing-property]' ).forEach( field => fields.set( field.dataset.spacingProperty, field ) );
			panel.querySelector( '.lieve-canvas-spacing-error' ).hidden = true;
			emphasizeSpacing();
			syncFields(); layout();
		}

		function spacingSide( element ) {
			const target = element?.closest?.( '[data-spacing-side], .lieve-canvas-spacing-handles [data-side]' );
			return target?.dataset.spacingSide || target?.dataset.side || '';
		}

		function emphasizeSpacing( side = '' ) {
			if ( editor?.kind !== 'spacing' ) { return; }
			const diagram = panel.querySelector( '.lieve-canvas-box-diagram' );
			if ( ! diagram ) { return; }
			diagram.dataset.side = side;
			for ( const [ edge, handle ] of handles ) {
				const highlighted = edge === side;
				handle.classList.toggle( 'is-emphasized', highlighted );
				bands.get( edge ).classList.toggle( 'is-emphasized', highlighted );
				fields.get( editor.mode + '-' + edge )?.parentElement.classList.toggle( 'is-emphasized', highlighted );
			}
		}

		function openSpacing() {
			if ( editor?.kind === 'spacing' ) { close( true ); return; }
			if ( layer.hidden || ! current( selected ) || ! canSpace( selected ) ) { return; }
			close();
			editor = { kind: 'spacing', owner: selected, mode: 'padding', device: lieveContext.styleDevice };
			panelHeader( 'Spacing' );
			panel.dataset.kind = 'spacing';
			delete panel.dataset.layout;
			panel.insertAdjacentHTML( 'beforeend', '<div class="lieve-canvas-spacing-modes" role="group" aria-label="Box spacing"><button type="button" data-spacing-mode="padding">Padding</button><button type="button" data-spacing-mode="margin">Margin</button></div><div class="lieve-canvas-spacing-values"></div><p class="lieve-canvas-spacing-error" role="status" hidden>Enter a valid CSS length.</p>' );
			const breakpoint = lieveContext.config.breakpoints.find( item => item.id === editor.device );
			const device = document.createElement( 'small' ); device.textContent = breakpoint?.label || breakpoint?.name || '';
			device.title = device.textContent;
			panel.querySelector( 'strong' ).insertAdjacentHTML( 'beforebegin', '<span class="lieve-canvas-spacing-symbol" aria-hidden="true">' + lieveContext.styleCategoryIcon( 'Spacing' ) + '</span>' );
			panel.querySelector( 'strong' ).after( device );
			spacingButton.setAttribute( 'aria-expanded', 'true' );
			panel.hidden = grips.hidden = false;
			spacingMode( 'padding' );
			panel.querySelector( '[data-spacing-mode="padding"]' ).focus( { preventScroll: true } );
		}

		function dragValue( session, side, values = spacingValues( session, true ), css = window.getComputedStyle( session.owner.root ) ) {
			const property = session.mode + '-' + side;
			const source = values[property];
			// A pixel drag must never silently turn a token or relative length into pixels.
			if ( source && ! /^[-+]?(?:\d+\.?\d*|\.\d+)px$|^0$/i.test( source ) ) { return null; }
			const value = css.getPropertyValue( property );
			return /^[-+]?(?:\d+\.?\d*|\.\d+)px$/.test( value ) ? { property, baseline: parseFloat( value ) } : null;
		}

		function beginDrag( event ) {
			const grip = event.target.closest( '[data-side]' ), session = editor;
			if ( ! grip || drag || ! event.isTrusted || ! event.isPrimary || event.button !== 0 || session?.kind !== 'spacing' || ! spacingCurrent( session ) || lieveContext.state.saving ) { return; }
			const data = dragValue( session, grip.dataset.side );
			if ( ! data ) { return; }
			event.preventDefault();
			const axis = [ 'top', 'bottom' ].includes( grip.dataset.side ) ? 'clientY' : 'clientX';
			const outward = [ 'top', 'left' ].includes( grip.dataset.side ) ? -1 : 1;
			const root = session.owner.root, style = root.style;
			const zoom = scale();
			grip.setPointerCapture( event.pointerId );
			drag = { ...data, grip, session, style, zoom, axis, pointer: event.pointerId, start: event[axis], sign: session.mode === 'padding' ? -outward : outward,
				hadStyle: root.hasAttribute( 'style' ), original: style.getPropertyValue( data.property ), priority: style.getPropertyPriority( data.property ), value: null };
			grip.classList.add( 'is-dragging' );
		}

		function moveDrag( event ) {
			if ( ! event.isTrusted || event.pointerId !== drag?.pointer ) { return; }
			if ( ! spacingCurrent( drag.session ) ) { stopDrag(); return; }
			const delta = ( event[drag.axis] - drag.start ) * drag.sign / drag.zoom;
			if ( drag.value === null && Math.abs( event[drag.axis] - drag.start ) < 3 ) { return; }
			const next = clamp( Math.round( drag.baseline + delta ), drag.session.mode === 'margin' ? -1000000 : 0, 1000000 );
			const value = next + 'px';
			drag.x = event.clientX;
			drag.y = event.clientY;
			if ( value === drag.value ) { return; }
			drag.value = value;
			drag.style.setProperty( drag.property, value, 'important' );
			fields.get( drag.property ).value = value;
			lieveContext.updateSelectionOutline();
		}

		function endDrag( event ) {
			if ( ! event.isTrusted || event.pointerId !== drag?.pointer ) { return; }
			const finished = stopDrag();
			if ( event.type === 'pointerup' && finished.value !== null && parseFloat( finished.value ) !== finished.baseline ) {
				changeSpacing( finished.session, finished.property, finished.value );
			}
			syncFields();
			lieveContext.updateSelectionOutline();
		}

		bar.addEventListener( 'click', event => {
			if ( ! event.isTrusted ) { return; }
			const button = event.target.closest( 'button' );
			if ( button === textButton ) { if ( editor?.kind === 'text' ) { close( true ); } else { openText(); } }
			if ( button === spacingButton ) { openSpacing(); }
		} );
		panel.addEventListener( 'click', event => {
			if ( ! event.isTrusted ) { return; }
			const button = event.target.closest( 'button' );
			if ( button?.matches( '[data-canvas-edit-close]' ) ) { close( true ); }
			if ( button?.matches( '[data-canvas-text-apply]' ) ) { applyText(); }
			if ( button?.matches( '[data-spacing-mode]' ) && spacingCurrent( editor ) ) { spacingMode( button.dataset.spacingMode ); }
		} );
		function commitField( field ) {
			if ( editor?.kind !== 'spacing' || ! field.isConnected ) { return; }
			field.removeAttribute( 'aria-invalid' );
			const valid = changeSpacing( editor, field.dataset.spacingProperty, field.value.trim() );
			field.setAttribute( 'aria-invalid', String( ! valid ) );
			panel.querySelector( '.lieve-canvas-spacing-error' ).hidden = valid && ! panel.querySelector( '[aria-invalid="true"]' );
			layout();
		}
		panel.addEventListener( 'change', event => { if ( event.isTrusted && event.target.matches( '[data-spacing-property]' ) ) { commitField( event.target ); } } );
		panel.addEventListener( 'input', event => {
			const preview = editor?.preview;
			if ( ! event.isTrusted || event.target !== editor?.field || ! preview || ! current( editor.owner ) || preview.node.parentNode !== editor.owner.root ) { return; }
			// Retain a line box while an author replaces all of the text.
			preview.node.data = editor.field.value || '\u00a0';
			lieveContext.updateSelectionOutline();
		} );
		panel.addEventListener( 'keydown', event => {
			if ( ! event.isTrusted || event.isComposing ) { return; }
			const command = event.metaKey || event.ctrlKey;
			if ( event.key === 'Escape' ) { event.preventDefault(); close( true ); }
			if ( event.key === 'Enter' && event.target.matches( '[data-spacing-property]' ) ) { event.preventDefault(); commitField( event.target ); }
			if ( editor?.kind === 'text' && ( command && [ 'Enter', 's' ].includes( event.key ) || event.key === 'Enter' && ! event.shiftKey && event.target.matches( '[data-canvas-text-value]' ) ) ) {
				event.preventDefault();
				if ( applyText() && event.key === 's' ) { lieveContext.save(); }
			}
		} );
		grips.innerHTML = sides.map( side => '<div data-band="' + side + '"></div><div data-side="' + side + '" title="Drag ' + side + ' spacing"></div>' ).join( '' );
		const handles = new Map( sides.map( side => [ side, grips.querySelector( '[data-side="' + side + '"]' ) ] ) );
		const bands = new Map( sides.map( side => [ side, grips.querySelector( '[data-band="' + side + '"]' ) ] ) );
		const measurement = document.createElement( 'output' );
		measurement.hidden = true;
		grips.appendChild( measurement );
		grips.addEventListener( 'pointerdown', beginDrag );
		grips.addEventListener( 'pointermove', moveDrag );
		[ 'pointerup', 'pointercancel', 'lostpointercapture' ].forEach( name => grips.addEventListener( name, endDrag ) );
		layer.addEventListener( 'pointerover', event => {
			const side = spacingSide( event.target );
			if ( side && ! drag ) { emphasizeSpacing( side ); }
		} );
		layer.addEventListener( 'pointerout', event => {
			if ( spacingSide( event.target ) && ! drag ) { emphasizeSpacing( spacingSide( event.relatedTarget ) || spacingSide( document.activeElement ) ); }
		} );
		layer.addEventListener( 'focusin', event => emphasizeSpacing( spacingSide( event.target ) ) );
		layer.addEventListener( 'focusout', event => emphasizeSpacing( spacingSide( event.relatedTarget ) ) );

		const listeners = new AbortController();
		document.addEventListener( 'pointerdown', event => {
			if ( editor && event.isTrusted && ! layer.contains( event.target ) && ! bar.contains( event.target ) && editor.kind === 'spacing' ) { close(); }
		}, { signal: listeners.signal } );
		window.addEventListener( 'blur', () => { if ( drag ) { stopDrag(); syncFields(); lieveContext.updateSelectionOutline(); } }, { signal: listeners.signal } );
		window.addEventListener( 'pagehide', () => close(), { signal: listeners.signal } );
		return { sync, openText, destroy() { close(); disposed = true; listeners.abort(); bar.remove(); layer.remove(); } };
	}
	return { mountCanvasEditing };
	};
} )();
