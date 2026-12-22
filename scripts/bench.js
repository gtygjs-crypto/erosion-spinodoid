import {generate} from '../src/core/field.js'
import {initial} from '../src/core/config.js'
for(let res of [64,72,144,168,224]){
 for(let key of ['erosion','scale','bias']){
 const values=[]
 for(let i=0;i<6;i++)values.push(generate({...initial,preview:res===64,[key]:50+i},res).stats.ms)
 console.log(res,key,values.join(','),'warm mean',values.slice(1).reduce((a,b)=>a+b)/5)
 }
}
