/* Small head bootstrap: saved columns are resolved before editor markup paints. */
( function () {
	'use strict';
	const limits = { left: { min: 210, max: 480 }, right: { min: 320, max: 560 } };
	function defaults( width ) { return width <= 1000 ? { left: 232, right: 320 } : width <= 1280 ? { left: 264, right: 340 } : { left: 298, right: 360 }; }
	function sanitize( value ) {
		return Object.fromEntries( Object.entries( limits ).map( ( [ side, range ] ) => [ side, typeof value?.[ side ] === 'number' && Number.isFinite( value[ side ] ) ? Math.round( Math.max( range.min, Math.min( range.max, value[ side ] ) ) ) : null ] ) );
	}
	function fit( preferences, width, collapsed = new Set() ) {
		const base = defaults( width ); const result = sanitize( preferences );
		for ( const side of Object.keys( result ) ) { result[ side ] = collapsed.has( side ) ? 0 : result[ side ] ?? base[ side ]; }
		const leftSpare = collapsed.has( 'left' ) ? 0 : result.left - limits.left.min;
		const rightSpare = collapsed.has( 'right' ) ? 0 : result.right - limits.right.min;
		const excess = Math.max( 0, result.left + result.right + 320 - width );
		const spare = leftSpare + rightSpare;
		if ( excess && spare ) {
			const reduction = Math.min( excess, spare );
			const left = Math.min( leftSpare, Math.round( reduction * leftSpare / spare ) );
			result.left -= left; result.right -= reduction - left;
		}
		return result;
	}
	function read( key ) { try { return sanitize( key ? JSON.parse( window.localStorage.getItem( key ) ) : null ); } catch ( error ) { return sanitize( null ); } }
	function bootstrap( key, root, width ) {
		const widths = fit( read( key ), width );
		for ( const side of Object.keys( limits ) ) {
			if ( width <= 900 ) { root.style.removeProperty( '--lv-panel-' + side ); }
			else { root.style.setProperty( '--lv-panel-' + side, widths[ side ] + 'px' ); }
		}
		return widths;
	}
	window.LievePanelLayout = { limits, defaults, sanitize, fit, read, bootstrap };
	if ( window.LievePanelLayoutConfig ) { bootstrap( window.LievePanelLayoutConfig.storageKey, document.documentElement, window.innerWidth ); }
}() );
