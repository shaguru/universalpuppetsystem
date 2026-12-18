const colors=exports.colors={}
for(const [key,value] of Object.entries({
 black:'393a46 21222c 11121b',charcoal:'626372 42434e 282736',navy:'47587c 293753 171e36',midnight:'303e63 182341 101227',
 smoke:'acacb4 7c7d89 4c4b59',silver:'f2f1ed d6d4d4 93949e',mist:'ffffff dbe6ee 97b3ca',iceblue:'e1f4ff aacdf7 699ace',
 pepper:'66626a 363342 201d2a',ash:'c5bab2 8b7973 594d4b',garnet:'bc4b68 732138 381832',blush:'ffe5d3 f6be9d c37768',
 umber:'df9865 ae6442 733322',rust:'ff9449 e95531 ab252b',walnut:'956454 603c32 361f23',slate:'758894 465564 283342',
 sagegray:'b4b8a3 828476 5e5b4f',pine:'4a7873 2a514d 1b3535',lagoon:'3fa5ad 007377 063846',petrol:'397985 224f5e 142f3c',
 olive:'8d936e 616548 363930',camel:'f4d1a1 d2a37b 915f48',grape:'985bc9 683296 391757',vermilion:'ff795b dc3923 9a1925',petal:'fff9f5 f6dfdd d69ca3'
}))colors[key]=value.split(' ').map(s=>'#'+s)
