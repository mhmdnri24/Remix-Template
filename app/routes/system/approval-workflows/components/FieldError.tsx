export function FieldError({errors}:{errors?:string[]}){return errors?.length?<p className="mt-1 text-xs text-red-600">{errors[0]}</p>:null;}
