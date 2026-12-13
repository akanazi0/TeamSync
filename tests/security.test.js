import test from 'node:test';
import assert from 'node:assert/strict';
import { securityHeaders, handleError } from '../src/middleware/security.js';

function request(method, origin, type = 'application/json') {
    const req = {path:'/api/projects',method,protocol:'http',get:key=>({origin,host:'example.test'})[key],is:value=>value===type};
    const result = {passed:false};
    const res = {set(headers){result.headers=headers;},status(code){result.status=code;return this;},json(body){result.body=body;return this;}};
    securityHeaders(req,res,()=>{result.passed=true;});
    return result;
}
test('HTTP security rejects foreign origin and non-JSON mutations', () => {
    assert.equal(request('POST','https://other.test').status,403);
    assert.equal(request('POST',undefined,'text/plain').status,415);
    assert.equal(request('GET',undefined).passed,true);
    assert.equal(request('GET',undefined).headers['X-Content-Type-Options'],'nosniff');
});
test('Render HTTPS origin validation remains compatible with proxy HTTP', () => {
    const saved=process.env.RENDER;
    try {
        process.env.RENDER='true';
        assert.equal(request('POST','https://example.test').passed,true);
        assert.equal(request('POST','http://example.test').status,403);
    } finally {
        if(saved===undefined) delete process.env.RENDER; else process.env.RENDER=saved;
    }
});
test('error middleware returns control when headers were already sent', () => {
    const error=new Error('Example');
    let observed;
    handleError(error,{}, {headersSent:true}, value=>{observed=value;});
    assert.equal(observed,error);
});
