const paths={
 bike:'<circle cx="5.2" cy="16" r="4"/><circle cx="18.8" cy="16" r="4"/><path d="m5 16 5-9 5 9H5m5-9h5l4 9M8 6h4m3-3h3l1 3"/>',
 gear:'<path d="m10 2 4 0 .7 3 2 .9 2.7-1.1 2 3.5-2.1 2 .2 2.4 2 2-2 3.6-2.8-.9-2 1-.7 3h-4l-.7-3-2-1-2.7 1-2-3.5 2.1-2-.1-2.5L.7 8.4l2-3.5 2.8.9 2-1z" transform="translate(1 .3) scale(.91)"/><circle cx="12" cy="12" r="3.3"/>',
 train:'<circle cx="6" cy="14" r="4"/><circle cx="13" cy="8.5" r="4.7"/><circle cx="19" cy="15.5" r="3.8"/><path d="M6 13v2m7-7v1m6 6v1"/>',
 hill:'<path d="m2 19 7-11 3 5 4-8 6 14H2zm10-6 2 3m1-9 2 3"/>',
 book:'<path d="M3 4h7a3 3 0 0 1 2 2 3 3 0 0 1 2-2h7v15h-7a3 3 0 0 0-2 1 3 3 0 0 0-2-1H3zM12 6v14"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 play:'<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',pause:'<path d="M7 4v16m10-16v16" stroke-width="4"/>',
 turn:'<path d="M4 9a8 8 0 1 1-1 6M4 3v6h6"/>',step:'<path d="m5 5 10 7-10 7zM19 5v14"/>',reset:'<path d="M4 9a8 8 0 1 1-1 6M4 3v6h6"/>',
 sliders:'<path d="M2 6h7m4 0h9M2 12h12m4 0h4M2 18h3m4 0h13"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
 camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>',
 layers:'<path d="m2 8 10-5 10 5-10 5zm0 5 10 5 10-5m-20 5 10 5 10-5"/>',
 note:'<path d="M4 3h16v18H4zm4 5h8m-8 4h8m-8 4h5"/>',plus:'<path d="M12 4v16M4 12h16"/>',
 down:'<path d="m6 9 6 6 6-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',compare:'<path d="M3 5h7v14H3zm11 0h7v14h-7z"/>',
 inspect:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',chart:'<path d="M3 3v17h19M5 14l5-5 4 2 6-7"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
 leaf:'<path d="M3 20C3 9 10 4 21 3c0 12-6 17-15 15m0 0 11-11"/>',save:'<path d="M12 3v11m-4-4 4 4 4-4M4 15v6h16v-6"/>',hand:'<path d="M7 12V7a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v7c0 4-2 7-6 7h-1c-3 0-5-2-7-5l-2-3c-1-2 1-4 3-2l2 2"/>'
};
export const icon=(k,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||'')+'</svg>';
export const blossom='<svg viewBox="0 0 60 60" fill="none" aria-hidden="true"><g fill="#d6a7a8" stroke="#835c60" stroke-width=".8">'+[0,72,144,216,288].map(a=>'<path transform="rotate('+a+' 30 30)" d="M30 30C19 24 19 14 22 8l5 2 3-6c8 7 9 19 0 26Z"/>').join('')+'</g><circle cx="30" cy="29" r="3" fill="#a78042"/></svg>';
